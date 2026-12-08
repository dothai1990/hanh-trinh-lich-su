#!/usr/bin/env python3
"""fetch_images.py - build-time downloader of free-licensed images from Wikimedia Commons.

Role:      Turn the reproducible CHOSEN list below into raw originals in
           assets/img/_src/<id-with-slash-as-dash>.<ext> + a JSON sidecar, and write
           assets/credits.json. Cut-outs are produced afterwards by tools/cutout.py
           (run `python tools/build_images.py`-style: `fetch_images.py --cutout`).
Inputs:    CHOSEN (below), Commons API (https://commons.wikimedia.org/w/api.php).
Outputs:   assets/img/_src/<chapter>-<name>.<ext> (+ .json sidecar with licence and
           author), assets/credits.json (array of credit records), and, with
           --cutout, the final assets/img/<chapter>/<name>.png|jpg via tools/cutout.py.
Invariants:
  * Only Public Domain / CC0 / CC BY / CC BY-SA files are accepted (is_allowed_license);
    NC, ND, GFDL-only, fair use and unknown strings are rejected.
  * Every request carries a descriptive User-Agent; calls are paced (>= 0.7 s apart).
  * Existing originals are not re-downloaded unless --force.
Failure:   A rejected licence or a network error on one image prints a message, the
           image is skipped and the exit code is 1 (other images are still processed).
Usage:     python tools/fetch_images.py [--only c05/trex,c01/earth] [--force] [--cutout]
           python tools/fetch_images.py --search "Eoraptor restoration"   (explore)
"""
import argparse
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "assets" / "img" / "_src"
CREDITS = ROOT / "assets" / "credits.json"
API = "https://commons.wikimedia.org/w/api.php"
UA = "HanhTrinhLichSu/1.0 (offline family kids app; datadto.ncb@gmail.com) python-urllib"
THUMB_W = 1600

# id -> Commons file title (reproducible choice list). The Vietnamese label is used as
# the credit title. Edit here, then re-run with --force --only <id>.
CHOSEN = {
    # ---- chapter 5 creatures --------------------------------------------------
    "c05/eoraptor": ("File:Herrerasaurus TD.png", "Herrerasaurus (khủng long đầu tiên)"),
    "c05/coelophysis": ("File:Coelophysis TD.png", "Coelophysis"),
    "c05/brachiosaurus": ("File:Brachiosaurus TD.png", "Brachiosaurus"),
    "c05/stegosaurus": ("File:Stegosaurus TD.png", "Stegosaurus"),
    "c05/allosaurus": ("File:Allosaurus TD.png", "Allosaurus"),
    "c05/pteranodon": ("File:Pteranodon TD.png", "Pteranodon"),
    "c05/ichthyosaurus": ("File:Leptonectes SW 1.png", "Ichthyosaurus (Leptonectes)"),
    "c05/elasmosaurus": ("File:Elasmosaurus platyurus (transparent).png", "Elasmosaurus"),
    "c05/mosasaurus": ("File:Mosasaurus.png", "Mosasaurus"),
    "c05/tyrannosaurus": ("File:Tyrannosaurus TD.png", "Tyrannosaurus rex"),
    "c05/triceratops": ("File:Triceratops TD.png", "Triceratops"),
    "c05/velociraptor": ("File:Velociraptor TD.png", "Velociraptor (có lông vũ)"),
    "c05/archaeopteryx": ("File:Archaeopteryx TD.png", "Archaeopteryx"),
    "c05/chicken": ("File:Roadside Rooster (8600896198).jpg", "Gà trống"),
    "c05/small_mammal": ("File:Juramaia NT.png", "Thú nhỏ thời khủng long (Juramaia)"),
    # ---- chapter 1 photos -----------------------------------------------------
    "c01/hubble_udf": ("File:NASA-HS201427a-HubbleUltraDeepField2014-20140603.jpg", "Hubble Ultra Deep Field"),
    "c01/crab_nebula": ("File:Crab Nebula.jpg", "Tinh vân Con Cua"),
    # ---- chapter 2 (Mặt Trời & Trái Đất) --------------------------------------
    "c02/sun": ("File:The Sun by the Atmospheric Imaging Assembly of NASA's Solar Dynamics Observatory - 20100819.jpg", "Mặt Trời (ảnh cực tím SDO)"),
    "c02/jupiter": ("File:Jupiter in true color.jpg", "Sao Mộc"),
    "c02/saturn": ("File:Saturn during Equinox.jpg", "Sao Thổ"),
    "c02/moon": ("File:Full moon.jpeg", "Mặt Trăng"),
    "c02/mars": ("File:Mars Valles Marineris.jpeg", "Sao Hỏa (ảnh Viking, bán cầu Valles Marineris)"),
    "c02/hl_tauri": ("File:HL Tau protoplanetary disk.jpg", "Đĩa bụi quanh sao HL Tauri"),
    # ---- chapter 3 (sự sống đầu tiên) -----------------------------------------
    "c03/black_smoker": ("File:High Rise black smoker.jpg", "Miệng phun nước nóng dưới đáy biển (black smoker)"),
    "c03/vent_life": ("File:Expl2366 - Flickr - NOAA Photo Library.jpg", "Sinh vật quanh miệng phun nước nóng"),
    "c03/stromatolites": ("File:Stromatolites in Sharkbay.jpg", "Stromatolite ở vịnh Shark (Úc)"),
    "c03/banded_iron": ("File:BIF Banded Iron Formation.jpg", "Đá sắt dải (banded iron)"),
    "c03/dickinsonia_fossil": ("File:Dickinsonia tenuis.jpg", "Hóa thạch Dickinsonia"),
    "c03/charnia_fossil": ("File:Charnia masoni.jpg", "Hóa thạch Charnia"),
    "c03/dickinsonia": ("File:202012 Dickinsonia.png", "Dickinsonia (tranh phục dựng)"),
    "c03/trilobite": ("File:Olenelloides NT.jpg", "Bọ ba thùy (Olenelloides)"),
    "c03/anomalocaris": ("File:20191203 Anomalocaris canadensis.png", "Anomalocaris"),
    "c03/hallucigenia": ("File:Hallucigenia fortis reconstruction.jpg", "Hallucigenia"),
    "c03/opabinia": ("File:20191108 Opabinia regalis.png", "Opabinia"),
    "c03/pikaia": ("File:Pikaia recon.png", "Pikaia"),
    # ---- chapter 4 (biển, đất liền, rừng than đá) ------------------------------
    "c04/jawless_fish": ("File:Arandaspis NT.jpg", "Cá không hàm (Arandaspis)"),
    "c04/dunkleosteus": ("File:Dunkleosteus intermedius.jpg", "Dunkleosteus"),
    "c04/shark": ("File:Cladoselache.png", "Cá mập cổ (Cladoselache)"),
    "c04/eusthenopteron": ("File:Eusthenopteron BW.jpg", "Eusthenopteron"),
    "c04/tiktaalik": ("File:Tiktaalik restoration (side view) by ObsidianSoul 02.png", "Tiktaalik"),
    "c04/acanthostega": ("File:Acanthostega gunnari.png", "Acanthostega"),
    "c04/meganeura": ("File:Meganeura Kiev.png", "Meganeura (chuồn chuồn khổng lồ)"),
    "c04/arthropleura": ("File:Arthropleura reconstruction.png", "Arthropleura (rết khổng lồ)"),
    "c04/dimetrodon": ("File:Dimetrodon TD.png", "Dimetrodon"),
    "c04/lystrosaurus": ("File:Lystr georg1DB.jpg", "Lystrosaurus"),
    "c04/lepidodendron": ("File:Lepidodendron.png", "Cây vảy (Lepidodendron)"),
    # ---- iteration 3 (explore scenes + cards, chapters 1 and 5) ----------------
    "c01/horn_antenna": ("File:Horn Antenna-in Holmdel, New Jersey.jpeg", "Ăng-ten sừng Holmdel (Bell Labs, 1959)"),
    "c01/jwst": ("File:JWST spacecraft model 2.png", "Kính thiên văn vũ trụ James Webb (minh họa)"),
    "c01/webb_deep_field": ("File:Webb's First Deep Field.jpg", "Ảnh trường sâu đầu tiên của Webb (SMACS 0723)"),
    "c01/hubble_telescope": ("File:Hubble Space Telescope spacecraft model.png", "Kính thiên văn vũ trụ Hubble (minh họa)"),
    "c01/andromeda": ("File:Andromeda galaxy.jpg", "Thiên hà Tiên Nữ (ảnh cực tím GALEX)"),
    "c05/sinosauropteryx": ("File:Sinosauropteryx lingyuanensis.png", "Sinosauropteryx (tranh phục dựng)"),
    "c05/oviraptor": ("File:Oviraptor TD.png", "Oviraptor (tranh phục dựng)"),
    "c05/citipati_nest": ("File:Citipati IGM 100 979 (2).jpg", "Hóa thạch Citipati ấp ổ trứng (bản đúc)"),
    "c05/mary_anning": ("File:Mary Anning painting.jpg", "Chân dung Mary Anning (tranh trước năm 1842)"),
    "c05/archaeopteryx_fossil": ("File:Archaeopteryx lithographica (Berlin specimen).jpg", "Hóa thạch Archaeopteryx (mẫu Berlin)"),
    "c05/sue_skeleton": ("File:Sue (Tyrannosaurus)-Field Museum.png", "Bộ xương Sue ở Bảo tàng Field"),
    "c05/kpg_boundary": ("File:Cretaceous-Tertiary boundary clay (Raton Formation, 65 Ma; southern Colorado, USA) (34782334145).jpg", "Lớp ranh giới K-Pg (Colorado, Mỹ)"),
    "c05/endeavour_launch": ("File:STS-89 night launch II.jpg", "Tàu con thoi Endeavour phóng lên (STS-89)"),
    "c01/earth": ("File:The Blue Marble, AS17-148-22727.jpg", "Trái Đất (Blue Marble)"),
    # ---- iteration 4 (chapters 6, 10, 11) --------------------------------------
    "c06/eohippus": ("File:Sifrhippus grangeri Wikipedia Juandertal.jpg", "Ngựa bình minh (Eohippus, tranh phục dựng)"),
    "c06/gastornis": ("File:Gastornis geiselensis24DB.jpg", "Gastornis (chim khổng lồ không biết bay, tranh phục dựng)"),
    "c06/early_primate": ("File:Plesiadapis3 NT.jpg", "Plesiadapis (họ hàng xa của khỉ, tranh phục dựng)"),
    "c06/pakicetus": ("File:Pakicetus BW.jpg", "Pakicetus (tranh phục dựng)"),
    "c06/ambulocetus": ("File:Ambulocetus BW.jpg", "Ambulocetus (tranh phục dựng)"),
    "c06/rodhocetus": ("File:Rhodocetus BW.jpg", "Rodhocetus (tranh phục dựng)"),
    "c06/basilosaurus": ("File:Basilosaurus cropped.png", "Basilosaurus (tranh phục dựng)"),
    "c06/blue_whale": ("File:Balaenoptera musculus NOAA.jpg", "Cá voi xanh (tranh vẽ của NOAA)"),
    "c06/woolly_mammoth": ("File:Woolly mammoth model Royal BC Museum in Victoria.jpg", "Voi ma mút lông dài (mô hình bảo tàng)"),
    "c06/woolly_rhino": ("File:Wooly Rhino15.jpg", "Tê giác lông dài (tranh phục dựng)"),
    "c06/smilodon": ("File:Smilodon fatalis Sergiodlarosa with a white background.png", "Hổ răng kiếm Smilodon (tranh phục dựng)"),
    "c06/megatherium": ("File:Megatherum DB.jpg", "Lười đất khổng lồ Megatherium (tranh phục dựng)"),
    "c10/catalan_atlas": ("File:Caravane Marco Polo.jpg", "Đoàn lạc đà trên bản đồ Catalan (1375)"),
    "c10/bactrian_camel": ("File:Camelus bactrianus in western Mongolia 06.jpg", "Lạc đà hai bướu"),
    "c10/silkworm": ("File:Bombix morí larva.jpg", "Con tằm ăn lá dâu"),
    "c10/marco_polo": ("File:Marco Polo Mosaic from Palazzo Tursi.jpg", "Marco Polo (tranh khảm thế kỷ 19)"),
    "c10/castle_photo": ("File:Bodiam Castle 2018.jpg", "Lâu đài Bodiam (nước Anh)"),
    "c10/armour": ("File:Armor for Field and Tournament MET sfma42.50.27 156625.jpg", "Bộ giáp sắt đầy đủ (Bảo tàng Met)"),
    "c10/tribute_giraffe": ("File:Tribute Giraffe with Attendant cropped.jpg", "Hươu cao cổ cống nạp nhà Minh (tranh Thẩm Độ)"),
    "c10/victoria_ship": ("File:Ortelius - Maris Pacifici 1589.jpg", "Bản đồ Thái Bình Dương 1589 có vẽ tàu Victoria"),
    "c10/watt_engine": ("File:Steam engine - Mr. Watt's double steam engine from his specification of 1782 LCCN2006691752.jpg", "Máy hơi nước của Watt (bản vẽ 1782)"),
    "c10/rocket": ("File:Steam locomotive rocket.png", "Đầu máy Rocket của Stephenson (tranh khắc)"),
    "c10/factory_engraving": ("File:Baines 1835-Weaving Shed.png", "Xưởng dệt máy hơi nước (tranh khắc 1835)"),
    "c10/volta_pile": ("File:Voltaic pile battery.png", "Pin Volta (tranh khắc)"),
    "c10/edison_bulb": ("File:Demonstration light bulb, stated to be the first light bulb ever lit in public, 1879, from Henry Ford collections - Museum of Science and Industry (Chicago) - DSC06446.JPG", "Bóng đèn sợi than năm 1879 (bộ sưu tập Henry Ford)"),
    "c10/bell_telephone": ("File:Alexander Graham Bell's big box telephone, 1876, one of the first commercially available telephones - National Museum of American History - DSC06223.JPG", "Chiếc điện thoại hộp của Bell (1876)"),
    "c11/leonardo_sketch": ("File:Design for a Flying Machine.jpg", "Bản vẽ máy bay của Leonardo da Vinci"),
    "c11/montgolfier": ("File:1783 balloonj.jpg", "Khinh khí cầu Montgolfier (tranh khắc năm 1786)"),
    "c11/wright_flyer": ("File:First flight2.jpg", "Chuyến bay đầu tiên của anh em nhà Wright (17/12/1903)"),
    "c11/sputnik": ("File:Sputnik 1.jpg", "Sputnik 1 (bản sao, ảnh Không quân Mỹ)"),
    "c11/saturn_v_launch": ("File:Apollo 11 Launch - GPN-2000-000630.jpg", "A-pô-lô 11 phóng lên (Saturn V)"),
    "c11/aldrin_moon": ("File:Aldrin Apollo 11.jpg", "Buzz Aldrin trên Mặt Trăng (AS11-40-5903)"),
    "c11/bootprint": ("File:Buzz Aldrin's bootprint on the Moon, AS11-40-5878.jpg", "Dấu giày trên Mặt Trăng (AS11-40-5878)"),
    "c11/earthrise": ("File:NASA Earthrise AS08-14-2383 Apollo 8 1968-12-24.jpg", "Trái Đất mọc (A-pô-lô 8, 1968)"),
    "c11/eniac": ("File:Glen Beck and Betty Snyder program the ENIAC in building 328 at the Ballistic Research Laboratory.jpg", "ENIAC và hai người lập trình"),
    "c11/first_web_server": ("File:CERN-first-server-p1030757.jpg", "Máy chủ web đầu tiên (CERN)"),
    "c11/pham_tuan": ("File:Phạm Tuân .JPG", "Anh hùng Phạm Tuân, người Việt Nam đầu tiên bay vào vũ trụ (ảnh năm 2012)"),
    "c09/ngoc_lu_drum": ("File:Ngoc Lu.jpg", "Trống đồng Ngọc Lũ (Hà Nam)"),
    # ---- iteration 6 (chapter 7, early humans) ---------------------------------
    "c07/lucy_cast": ("File:Cast of the skeleton of Lucy at MHNG-IMG 1481-black.jpg", "Bộ xương Lucy (bản đúc, Bảo tàng Lịch sử tự nhiên Geneva)"),
    "c07/lucy_reconstruction": ("File:Australopithecus afarensis („Lucy) Rekonstruktion.jpg", "Lucy (mô hình phục dựng ở Bảo tàng Neanderthal)"),
    "c07/laetoli_footprints": ("File:Laetoli footprints replica.jpg", "Dấu chân ở Laetoli (bản sao trong bảo tàng)"),
    "c07/oldowan_chopper": ("File:Galet MHNT PRE.2009.0.200.1.jpg", "Công cụ đá ghè kiểu cổ nhất (bảo tàng Toulouse)"),
    "c07/hand_axe": ("File:Biface Stellenbosch MHNT PRE 2009.0.195.1 Global fond.jpg", "Rìu tay bằng đá (Stellenbosch, Nam Phi; bảo tàng Toulouse)"),
    "c07/turkana_boy": ("File:Homo-erectus Turkana-Boy (Ausschnitt) Fundort Nariokotome, Kenia, Rekonstruktion im Neanderthal Museum (cropped).jpg", "Cậu bé Turkana (mô hình phục dựng ở Bảo tàng Neanderthal)"),
    "c07/jebel_irhoud": ("File:Homo sapiens sapiens (Fundort Jebel Irhoud Marokko).jpg", "Người tinh khôn ở Jebel Irhoud (mô hình phục dựng ở Bảo tàng Neanderthal)"),
    "c07/neanderthal": ("File:Homo sapiens neanderthalensis (Fundort Gibraltar).jpg", "Người Nê-an-đéc-tan (mô hình phục dựng ở Bảo tàng Neanderthal)"),
    "c07/hand_stencils": ("File:Cueva de las Manos Argentina - panoramio (4).jpg", "Hình bàn tay in trên vách đá, hang Cueva de las Manos (Argentina)"),
    "c07/chauvet_horses": ("File:Paintings from the Chauvet cave (museum replica).jpg", "Tranh ngựa hang Chauvet (bản sao trong bảo tàng Brno)"),
    "c07/lascaux_painting": ("File:Lascaux II.jpg", "Tranh hang Lascaux (bản sao Lascaux II)"),
    "c07/chimpanzee": ("File:Portrait of an Chimpanzee.jpg", "Một chú tinh tinh ngày nay"),
    "c07/lascaux_megaloceros": ("File:Lascaux, Megaloceros.jpg", "Tranh hươu khổng lồ hang Lascaux (bản sao)"),
    "c07/jebel_irhoud_skull": ("File:Jebel Irhoud-1 NMNH.jpg", "Sọ Jebel Irhoud 1 (bản đúc)"),
    "c07/bone_needle": ("File:Aiguille os 246.1 Global.jpg", "Kim khâu bằng xương thời đồ đá cũ (bảo tàng Toulouse)"),
    "c07/bone_flute": ("File:Flöte aus Gänsegeierknochen vom Hohle Fels im urmu.jpg", "Sáo xương chim ở hang Hohle Fels (Đức)"),
    "c07/homo_habilis": ("File:Homo habilis - forensic facial reconstruction.png", "Người khéo tay Homo habilis (tranh phục dựng khuôn mặt)"),
    # ---- iteration 7 (chapter 8, ancient civilisations; chapter 9 rest) -------
    "c08/flint_sickle": ("File:Dagon Museum, Neolithic Sickle.JPG", "Liềm đá lửa thời đồ đá mới (bảo tàng Dagon, Haifa)"),
    "c08/einkorn_wheat": ("File:Triticum monococcum MHNT.BOT.2015.2.37.jpg", "Bó bông lúa mì một hạt (einkorn)"),
    "c08/saddle_quern": ("File:Saddle Quern and Rubbing Stone.jpg", "Cối đá phẳng và đá xát để xay hạt"),
    "c08/wild_goat": ("File:Kri-kri 1.jpg", "Dê hoang kri-kri ở đảo Crete (họ hàng gần của tổ tiên dê nhà)"),
    "c08/catalhoyuk_reconstruction": ("File:Reconstruction of Neolithic buildings in Çatalhöyük.jpg", "Nhà thời đồ đá mới Çatalhöyük (dựng lại)"),
    "c08/jericho_tower": ("File:Tower of Jericho.jpg", "Tháp đá Giê-ri-cô"),
    "c08/hemudu_rice_bowl": ("File:Pottery bowl with rice grain, unearthed at Hemudu Site.jpg", "Bát gốm có hạt lúa (Hà Mỗ Độ, Trung Quốc)"),
    "c08/proto_cuneiform": ("File:Numerical and proto cuneiforms tablets - Oriental Institute.jpg", "Bảng đất sét ghi số và dấu chữ đầu tiên"),
    "c08/school_tablet": ("File:Cuneiform tablet- school exercise tablet, Urra=hubullu, tablet 1 MET vs86 11 435.jpg", "Bảng đất sét bài tập của học trò (Bảo tàng Met)"),
    "c08/ljubljana_wheel": ("File:Ljubljana Marshes Wheel with axle (oldest wooden wheel yet discovered).jpg", "Bánh xe gỗ cổ ở đầm lầy Ljubljana"),
    "c08/giza_pyramids": ("File:Giza Great Pyramid of Khufu (9793885004).jpg", "Kim tự tháp Gi-da"),
    "c08/hieroglyphs": ("File:Thebes, Medinet Habu, Egypt, Temple of Ramesses III, Egyptian hieroglyphs, Ancient Egypt.jpg", "Chữ tượng hình khắc trên tường đền"),
    "c08/rosetta_stone": ("File:Rosetta Stone.JPG", "Phiến đá Rosetta"),
    "c08/olympia_stadium": ("File:OlympicRaceTrackOlympia.JPG", "Sân vận động cổ ở Ô-lim-pi-a"),
    "c08/epidaurus_theatre": ("File:Theatre of Epidaurus OLC.jpg", "Nhà hát cổ Ê-pi-đau-rốt"),
    "c08/parthenon": ("File:Parthenon east Acropolis, Athens, Greece.jpg", "Đền Pác-tê-nông ngày nay"),
    "c08/via_appia": ("File:Rome Lazio Via Appia Antica.jpg", "Đường Áp-pi-a cổ"),
    "c08/pont_du_gard": ("File:Pont du Gard BLS.jpg", "Cầu máng Pông đu Ga"),
    "c08/colosseum": ("File:Colosseum of Rome and Roman forum.jpg", "Colosseum ở Rô-ma"),
    "c08/beacon_tower": ("File:Beacon tower, JinShan Ridge Great Wall.jpg", "Tháp phong hỏa trên Vạn Lý Trường Thành"),
    "c08/great_wall": ("File:The Mutianyu section of the Great Wall of China.jpg", "Vạn Lý Trường Thành ở Mộ Điền Dụ"),
    "c08/gobekli_tepe": ("File:Gobekli Tepe 2.jpg", "Những cột đá ở Göbekli Tepe"),
    "c08/ziggurat_ur": ("File:Ziggarat of Ur 001.jpg", "Tháp bậc Ur (đã dựng lại một phần)"),
    "c08/nile_today": ("File:Nile River, Felucca boats, Aswan, Egypt.jpg", "Sông Nin với thuyền buồm"),
    "c08/olive_wreath": ("File:Kotinos dark background.jpg", "Vòng lá ô-liu (kotinos)"),
    "c08/pantheon_dome": ("File:Interior oculus of the Rome Pantheon.jpg", "Mái vòm đền Pantheon"),
    "c08/great_wall_1907": ("File:Greatwall China (1907) Herbert G. Ponting (RESTORED) (4071712625).jpg", "Vạn Lý Trường Thành năm 1907 (ảnh cũ)"),
    "c08/han_wall_ruins": ("File:Great Wall of Han Dynasty.jpg", "Tường đất nện thời Hán ở sa mạc (Cam Túc)"),
    "c08/standard_ur_peace": ("File:Standard of Ur - Peace Panel - Sumer.jpg", "Tấm Cờ hiệu Ur, mặt hòa bình (bảo tàng Anh)"),
    "c08/domestic_goat": ("File:Hausziege 04.jpg", "Dê nhà"),
    "c09/hat_mon_temple": ("File:Đền Hát Môn.jpg", "Đền Hát Môn (Hà Nội)"),
    "c09/elephant": ("File:Elephas maximus.png", "Voi châu Á"),
    "c09/linh_xung_stele": ("File:Stele commemorating the founding of Linh Xung pagoda by Ly Thuong Kiet, Thanh Hoa province, 7th year of the Thien Phu Due Vo reign (1126 AD), stone - National Museum of Vietnamese History - Hanoi, Vietnam - DSC05540.JPG", "Tấm bia đá năm 1126 (Bảo tàng Lịch sử Quốc gia)"),
    "c09/bach_dang_stakes": ("File:Cọc nhọn Bạch Đằng 1288.JPG", "Cọc gỗ Bạch Đằng năm 1288 (Bảo tàng Lịch sử TP.HCM)"),
    "c09/kiep_bac_temple": ("File:Den kiep bac.jpg", "Cổng đền Kiếp Bạc"),
    "c09/tay_son_drum": ("File:Trống trận thời Tây Sơn.jpg", "Trống thời Tây Sơn (Bảo tàng Quang Trung)"),
    "c09/peach_blossom": ("File:Hoa đào.JPG", "Hoa đào ngày Tết"),
    "c09/nqsh_1924_page": ("File:Nam-quốc sơn-hà Nam-đế cư, Tiệt-nhiên định phận tự thiên thư... - Phạm Quỳnh - Bùi Quang Tuấn (13 August 2020).jpg", "Trang sách in năm 1924 chép bài thơ Nam quốc sơn hà"),
    "c09/song_cau": ("File:Song Cau ThoHa Xom1.JPG", "Sông Cầu ngày nay (Thọ Hà)"),
    "c09/bach_dang_replica": ("File:Bãi cọc cửa sông Bạch Đằng.jpg", "Bãi cọc dựng lại ngày nay (mô hình) ở Bạch Đằng"),
    "c09/pho_minh_tower": ("File:Tháp Phổ Minh.jpg", "Tháp Phổ Minh (thời Trần)"),
}

# Commons gives some files no usable author line (a donation notice, "Unknown author Unknown author");
# the credit shows this plain-language author instead. Reviewed per file; licence is never touched here.
AUTHOR_FIX = {
    "c10/armour": "Bảo tàng Nghệ thuật Metropolitan (Met Open Access)",
    "c10/tribute_giraffe": "Thẩm Độ (Shen Du, 1357-1434), bản chép lưu ở Bảo tàng Nghệ thuật Philadelphia",
    "c10/rocket": "Không rõ (tranh khắc thế kỷ 19)",
    "c11/eniac": "Quân đội Hoa Kỳ (ảnh tư liệu)",
    "c11/montgolfier": "Không rõ (tranh khắc năm 1786)",
    "c11/aldrin_moon": "Neil Armstrong (NASA)",
    "c11/bootprint": "Buzz Aldrin (NASA)",
    "c11/wright_flyer": "John T. Daniels",
    "c05/mary_anning": "Mr. Grey (tranh trước năm 1842)",
    "c08/proto_cuneiform": "Daderot (ảnh bảng đất sét của Viện Đông phương, Chicago)",
    "c08/school_tablet": "Bảo tàng Nghệ thuật Metropolitan (Met Open Access)",
    "c09/kiep_bac_temple": "Handyhuy",
    "c09/nqsh_1924_page": "Phạm Quỳnh (sách in năm 1924; ảnh chụp trang do Bùi Quang Tuấn)",
}

# Files that carry TWO free licence templates on Commons: the record uses the stricter reading (the one that
# demands attribution, which the credits page always gives) instead of Commons' "Public domain" short name.
# Verified per file against the wikitext; the licence is still checked with is_allowed_license().
LICENSE_FIX = {
    # {{cc-by-2.0}} + {{PD-USGov-NOAA}}; the author is University of Washington + NOAA, and UW is not a federal body
    "c03/vent_life": ("CC BY 2.0", "https://creativecommons.org/licenses/by/2.0"),
}

_ALLOWED = re.compile(r"^(public domain|pd\b|cc0|cc[- ]by(?![- ]?(nc|nd))(-sa)?\b)", re.I)
_BANNED = re.compile(r"(?:^|[-\s])(nc|nd)(?:[-\s]|$)|fair use|gfdl\s*$|unknown|all rights", re.I)


def is_allowed_license(short_name):
    """True only for Public Domain / CC0 / CC BY / CC BY-SA (any version)."""
    s = (short_name or "").strip()
    if not s or _BANNED.search(s):
        return False
    return bool(_ALLOWED.match(s))


def strip_html(text):
    """Plain-text version of a Commons HTML snippet (author field)."""
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(text)
    text = re.sub(r"email:\S+|\(?\s*https?://\S+\)?", "", text)
    text = re.sub(r"\(?\s*[\w.+-]+@[\w.-]+\s*\)?", "", text)
    text = re.sub(r"^\s*creator\s*:\s*", "", text, flags=re.I)
    text = re.sub(r"\s+\)", "", text)
    text = re.sub(r"\s*e-?mail\s*:?\s*$", "", text, flags=re.I)  # "Nobu Tamura Email:" stump
    text = re.sub(r"\s+", " ", text)
    if text.count("(") > text.count(")"):  # a URL inside the bracket was stripped: drop the stump
        text = text[:text.rindex("(")]
    return re.sub(r"\s+,", ",", text).strip(" ,;")


_last = [0.0]


def _get(url, binary=False):
    wait = 0.7 - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            _last[0] = time.time()
            return data if binary else json.loads(data.decode("utf-8"))
        except Exception as e:  # noqa: BLE001 - retry on 429/5xx/network
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))
            print("  retry after:", e, file=sys.stderr)


def api(**params):
    params["format"] = "json"
    return _get(API + "?" + urllib.parse.urlencode(params))


def image_info(title):
    """Commons imageinfo (+extmetadata) for one File: title, or None if missing."""
    r = api(action="query", titles=title, prop="imageinfo",
            iiprop="url|size|mime|extmetadata", iiurlwidth=THUMB_W, redirects=1)
    for pg in r.get("query", {}).get("pages", {}).values():
        if "imageinfo" in pg:
            return pg["title"], pg["imageinfo"][0]
    return None


def search(query, limit=10):
    r = api(action="query", generator="search", gsrsearch=query, gsrnamespace=6,
            gsrlimit=limit, prop="imageinfo", iiprop="size|mime|extmetadata")
    out = []
    for pg in sorted(r.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        ii = pg["imageinfo"][0]
        m = ii.get("extmetadata", {})
        out.append((pg["title"], ii["mime"], ii["width"], ii["height"],
                    m.get("LicenseShortName", {}).get("value", "?"),
                    strip_html(m.get("Artist", {}).get("value", ""))[:40]))
    return out


_LIC_HINT = re.compile(r"cc[-_ ]|pd[-_ ]|public|licen|copyright|self|free|gfdl|attribution|fal", re.I)


def wikitext_templates(title):
    """Licence-looking templates found in the file page wikitext (rule 6: read the TEMPLATE, not the API short name).
    Returns a list such as ['self|cc-by-sa-4.0', 'PD-user']; a failed read gives []."""
    r = api(action="query", titles=title, prop="revisions", rvprop="content", rvslots="main", redirects=1)
    out = []
    for pg in r.get("query", {}).get("pages", {}).values():
        txt = pg.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("*", "")
        for m in re.finditer(r"\{\{\s*([^{}]+?)\s*\}\}", txt):
            body = m.group(1)
            if _LIC_HINT.search(body.split("|")[0]) or re.search(r"cc-|cc0|cc-zero|PD", body):
                out.append(body.strip()[:80])
    return out


_TPL_BAD = re.compile(r"(?:^|[-_ |])(nc|nd)(?:[-_ |]|$)|fair[- ]?use|copyrighted|non-?free|no[- ]?derivs", re.I)


def credit_record(asset_id, label, title, ii):
    m = ii.get("extmetadata", {})
    g = lambda k: m.get(k, {}).get("value", "")  # noqa: E731
    return {
        "id": asset_id,
        "title": label,
        "author": AUTHOR_FIX.get(asset_id) or strip_html(g("Artist")) or strip_html(g("Credit")) or "Không rõ",
        "license": LICENSE_FIX.get(asset_id, (g("LicenseShortName"), ""))[0],
        "licenseUrl": (LICENSE_FIX[asset_id][1] if asset_id in LICENSE_FIX else g("LicenseUrl")) or "",
        "source": ii.get("descriptionurl") or "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
        "changes": "",
    }


def fetch_one(asset_id, force=False):
    """Download one chosen image into _src; returns its credit record or None."""
    title, label = CHOSEN[asset_id]
    if not title:
        print(f"[{asset_id}] no title chosen yet", file=sys.stderr)
        return None
    got = image_info(title)
    if not got:
        print(f"[{asset_id}] NOT FOUND on Commons: {title}", file=sys.stderr)
        return None
    real_title, ii = got
    rec = credit_record(asset_id, label, real_title, ii)
    if not is_allowed_license(rec["license"]):
        print(f"[{asset_id}] REJECTED licence '{rec['license']}' for {real_title}", file=sys.stderr)
        return None
    tpls = wikitext_templates(real_title)
    rec["templates"] = tpls
    if any(_TPL_BAD.search(t) for t in tpls):
        print(f"[{asset_id}] REJECTED wikitext template {tpls} for {real_title}", file=sys.stderr)
        return None
    print(f"[{asset_id}] licence {rec['license']} | author {rec['author'][:40]} | templates {tpls}")
    mime = ii["mime"]
    # PNG stays PNG (alpha); big originals use the 1600px thumbnail url to stay light.
    ext = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/tiff": "png"}.get(mime, "png")
    url = ii.get("thumburl") if ii["width"] > THUMB_W and ii.get("thumburl") else ii["url"]
    if asset_id.startswith("c01/") and ii["width"] > THUMB_W:
        url = ii.get("thumburl") or ii["url"]  # photos are resized to <=2400 later anyway
    dest = SRC_DIR / (asset_id.replace("/", "-") + "." + ext)
    SRC_DIR.mkdir(parents=True, exist_ok=True)
    if force or not dest.exists():
        print(f"[{asset_id}] downloading {real_title} ({rec['license']})")
        dest.write_bytes(_get(url, binary=True))
    rec["file_title"] = real_title
    rec["src_file"] = dest.name
    dest.with_suffix(dest.suffix + ".json").write_text(
        json.dumps(rec, ensure_ascii=False, indent=2), encoding="utf-8")
    return rec


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--only", help="comma separated asset ids")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--search", help="explore Commons: print candidates and exit")
    ap.add_argument("--info", help="print licence short name, author, size and wikitext templates of File: titles (separated by ';')")
    ap.add_argument("--cutout", action="store_true", help="run tools/cutout.py afterwards")
    a = ap.parse_args(argv)
    if a.search:
        for row in search(a.search):
            print(" | ".join(str(x) for x in row), "| OK" if is_allowed_license(row[4]) else "| REJECT")
        return 0
    if a.info:
        for t in a.info.split(";"):
            t = t.strip()
            got = image_info(t)
            if not got:
                print("NOT FOUND:", t)
                continue
            rt, ii = got
            rec = credit_record("x/x", "", rt, ii)
            print(f"{rt} | {ii['mime']} {ii['width']}x{ii['height']} | {rec['license']} | {rec['author'][:40]} | {wikitext_templates(rt)}")
        return 0
    ids = a.only.split(",") if a.only else list(CHOSEN)
    bad = 0
    for i in ids:
        try:
            if not fetch_one(i, a.force):
                bad += 1
        except Exception as e:  # noqa: BLE001
            print(f"[{i}] ERROR {e}", file=sys.stderr)
            bad += 1
    if a.cutout:
        sys.path.insert(0, str(Path(__file__).parent))
        import cutout
        cutout.build_all()
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
