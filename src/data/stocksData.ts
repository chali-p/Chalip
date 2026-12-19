import type { CompanyProfileThai, DailyBar, StockMeta, StockSeriesData } from '../types';

const TODAY_ANCHOR = new Date('2026-11-26T00:00:00Z');

const PROFILE_DB: Record<string, CompanyProfileThai> = {
  NVDA: {
    business: 'ออกแบบชิปประมวลผลกราฟิก (GPU) และแพลตฟอร์ม AI ระดับโลก สร้างรายได้หลักจากศูนย์ข้อมูล (Data Center), เกมมิ่ง และยานยนต์ไร้คนขับ',
    leadership: 'ก่อตั้งโดย Jensen Huang, Chris Malachowsky และ Curtis Priem ปัจจุบันบริหารโดย Jensen Huang (CEO)',
    strength: 'มีระบบนิเวศซอฟต์แวร์ CUDA ที่แข็งแกร่งและครองส่วนแบ่งชิปฝึกสอน AI ระดับสูงมากที่สุดในโลก',
  },
  PLTR: {
    business: 'พัฒนาแพลตฟอร์มวิเคราะห์ข้อมูลขนาดใหญ่และ AI สำหรับองค์กรและหน่วยงานความมั่นคง (Foundry, Gotham และ AIP)',
    leadership: 'ก่อตั้งโดย Peter Thiel, Alex Karp, Stephen Cohen และคณะ ปัจจุบันมี Alex Karp เป็น CEO',
    strength: 'ซอฟต์แวร์เชื่อมโยงข้อมูลเชิงลึกและระบบความปลอดภัยระดับรัฐบาล ทำให้ลูกค้าองค์กรเปลี่ยนไปใช้คู่แข่งได้ยาก',
  },
  ONDS: {
    business: 'พัฒนาเทคโนโลยีเครือข่ายไร้สายความเร็วสูงสำหรับอุตสาหกรรมและระบบโดรนอัตโนมัติเชิงพาณิชย์ (Ondas Networks & American Robotics)',
    leadership: 'ก่อตั้งและนำทัพโดย Eric Brock (Chairman & CEO) ผู้เชี่ยวชาญด้านเทคโนโลยีและการเงิน',
    strength: 'ถือสิทธิบัตรเครือข่ายไร้สาย 802.16t และโซลูชันโดรนอัตโนมัติที่ผ่านมาตรฐาน FAA สำหรับโครงสร้างพื้นฐานสำคัญ',
  },
  TSLA: {
    business: 'ผลิตและจำหน่ายรถยนต์ไฟฟ้า (EV), ระบบกักเก็บพลังงานแสงอาทิตย์ และพัฒนาซอฟต์แวร์ขับขี่อัตโนมัติกับหุ่นยนต์',
    leadership: 'ก่อตั้งโดย Martin Eberhard, Marc Tarpenning และ Elon Musk ร่วมขับเคลื่อน ปัจจุบัน Elon Musk เป็น CEO',
    strength: 'มีเครือข่ายสถานีชาร์จ Supercharger ครอบคลุมทั่วโลก การผลิตแบบครบวงจร และฐานข้อมูลขับขี่อัตโนมัติขนาดมหึมา',
  },
  AAPL: {
    business: 'ออกแบบและจำหน่าย iPhone, Mac, iPad, อุปกรณ์สวมใส่ รวมถึงรายได้บริการดิจิทัลอย่าง App Store, iCloud และ Apple Pay',
    leadership: 'ก่อตั้งโดย Steve Jobs, Steve Wozniak และ Ronald Wayne ปัจจุบันบริหารโดย Tim Cook (CEO)',
    strength: 'ความภักดีของฐานลูกค้าทั่วโลกสูงมาก ระบบนิเวศฮาร์ดแวร์และซอฟต์แวร์เชื่อมต่อกันไร้รอยต่อพร้อมกระแสเงินสดแข็งแกร่ง',
  },
  AMD: {
    business: 'ออกแบบชิปประมวลผล CPU (Ryzen, EPYC) และ GPU (Radeon, Instinct) สำหรับคอมพิวเตอร์ เซิร์ฟเวอร์ และ AI Data Center',
    leadership: 'ก่อตั้งโดย Jerry Sanders ปัจจุบันบริหารโดย Dr. Lisa Su (Chair & CEO)',
    strength: 'สถาปัตยกรรม Chiplet ที่คุ้มค่าต่อประสิทธิภาพ ช่วยชิงส่วนแบ่งตลาดเซิร์ฟเวอร์และโน้ตบุ๊กอย่างต่อเนื่อง',
  },
  MSFT: {
    business: 'ผู้พัฒนาซอฟต์แวร์องค์กร Windows, Office 365, บริการคลาวด์ Azure และโซลูชัน AI Copilot สำหรับธุรกิจทั่วโลก',
    leadership: 'ก่อตั้งโดย Bill Gates และ Paul Allen ปัจจุบันนำโดย Satya Nadella (Chairman & CEO)',
    strength: 'เป็นโครงสร้างพื้นฐานซอฟต์แวร์และคลาวด์ที่องค์กรทั่วโลกขาดไม่ได้ พร้อมพันธมิตรเชิงลึกด้าน AI ระดับแนวหน้า',
  },
  AMZN: {
    business: 'ผู้นำอีคอมเมิร์ซระดับโลก เจ้าของบริการคลาวด์อันดับหนึ่ง AWS รวมถึงธุรกิจโฆษณาดิจิทัลและโลจิสติกส์',
    leadership: 'ก่อตั้งโดย Jeff Bezos ปัจจุบันบริหารโดย Andy Jassy (CEO)',
    strength: 'เครือข่ายคลังสินค้าจัดส่งรวดเร็วและเครื่องยนต์ทำกำไรหลักจากคลาวด์ AWS ที่มีส่วนแบ่งตลาดสูงสุด',
  },
  META: {
    business: 'ให้บริการแพลตฟอร์มโซเชียลมีเดีย Facebook, Instagram, WhatsApp และพัฒนาเทคโนโลยี AI กับแว่นตาอัจฉริยะ Metaverse',
    leadership: 'ก่อตั้งและบริหารโดย Mark Zuckerberg (Founder, Chairman & CEO)',
    strength: 'มีผู้ใช้งานมากกว่า 3 พันล้านคนต่อวัน พร้อมระบบยิงโฆษณาที่ขับเคลื่อนด้วย AI แม่นยำสูง',
  },
  GOOGL: {
    business: 'ผู้ให้บริการค้นหาข้อมูล Google Search, YouTube, ระบบปฏิบัติการ Android และ Google Cloud พร้อมโฆษณาดิจิทัล',
    leadership: 'ก่อตั้งโดย Larry Page และ Sergey Brin ปัจจุบันบริหารโดย Sundar Pichai (CEO)',
    strength: 'ครองตลาด Search และวิดีโอออนไลน์ระดับโลก พร้อมโครงสร้างพื้นฐาน AI และข้อมูลมหาศาล',
  },
  'BDMS.BK': {
    business: 'เครือโรงพยาบาลเอกชนที่ใหญ่ที่สุดในประเทศไทย (กรุงเทพ, สมิติเวช, บีเอ็นเอช, พญาไท, เปาโล) ครอบคลุมผู้ป่วยไทยและต่างชาติ',
    leadership: 'ก่อตั้งโดย นพ.ปราเสริฐ ปราสาททองโอสถ ปัจจุบันบริหารโดย พญ.ปรมาภรณ์ ปราสาททองโอสถ (CEO)',
    strength: 'มีเครือข่ายโรงพยาบาลและศูนย์การแพทย์เฉพาะทางกว่า 50 แห่งทั่วไทยและกัมพูชา รองรับ Medical Tourism เต็มรูปแบบ',
  },
  'PTT.BK': {
    business: 'บริษัทพลังงานครบวงจรแห่งชาติ ดำเนินธุรกิจก๊าซธรรมชาติ น้ำมัน ปิโตรเคมี การกลั่น และขยายสู่ธุรกิจไฟฟ้าและ EV',
    leadership: 'รัฐวิสาหกิจที่จัดตั้งโดยภาครัฐไทย ปัจจุบันบริหารโดย ดร.คงกระพัน อินทรแจ้ง (CEO)',
    strength: 'เป็นโครงสร้างพื้นฐานพลังงานหลักของประเทศ มีท่อก๊าซธรรมชาติและเครือข่ายปั๊มน้ำมัน PTT Station ครอบคลุมมากที่สุด',
  },
  'DELTA.BK': {
    business: 'ผลิตและส่งออกชิ้นส่วนอิเล็กทรอนิกส์และระบบจัดการพลังงาน (Power Electronics) สำหรับ Data Center, AI Server และรถยนต์ EV',
    leadership: 'บริษัทในเครือ Delta Electronics ไต้หวัน (ก่อตั้งโดย Bruce Cheng) บริหารในไทยโดย Victor Cheng (CEO)',
    strength: 'เป็นซัพพลายเออร์สำคัญด้านระบบจ่ายไฟประสิทธิภาพสูงให้ศูนย์ข้อมูล AI และผู้ผลิต EV ชั้นนำระดับโลก',
  },
  'KBANK.BK': {
    business: 'ธนาคารพาณิชย์ชั้นนำของไทย ให้บริการสินเชื่อธุรกิจ เอสเอ็มอี บัตรเครดิต บริหารความมั่งคั่ง และแอป K PLUS',
    leadership: 'ก่อตั้งโดยตระกูลล่ำซำ (บัญชา ล่ำซำ) ปัจจุบันบริหารโดย คุณขัตติยา อินทรวิชัย (CEO)',
    strength: 'ฐานลูกค้าดิจิทัลผ่านแอป K PLUS ใหญ่เป็นอันดับต้นๆ ของไทยและแข็งแกร่งในกลุ่มสินเชื่อ SME',
  },
  'ADVANC.BK': {
    business: 'ผู้ให้บริการเครือข่ายสื่อสาร 5G อินเทอร์เน็ตบ้าน AIS Fibre3 และโซลูชันดิจิทัลองค์กรอันดับ 1 ของไทย',
    leadership: 'ก่อตั้งโดยกลุ่มชินวัตร ปัจจุบันบริหารโดย คุณสมชัย เลิศสุทธิวงค์ (CEO)',
    strength: 'คลื่นความถี่ครบทุกย่าน ฐานลูกค้ามือถือและบรอดแบนด์คุณภาพสูงพร้อมกระแสเงินสดมั่นคง',
  },
  'AOT.BK': {
    business: 'บริหารท่าอากาศยานนานาชาติหลัก 6 แห่งของไทย ได้แก่ สุวรรณภูมิ ดอนเมือง ภูเก็ต เชียงใหม่ หาดใหญ่ และแม่ฟ้าหลวง',
    leadership: 'รัฐวิสาหกิจภายใต้กระทรวงการคลัง ปัจจุบันบริหารโดย ดร.กีรติ กิจมานะวัฒน์ (กรรมการผู้อำนวยการใหญ่)',
    strength: 'ผูกขาดประตูการบินหลักของไทย ได้ประโยชน์โดยตรงจากการฟื้นตัวและการเติบโตของการท่องเที่ยวโลก',
  },
  'CPALL.BK': {
    business: 'ผู้บริหารร้านสะดวกซื้อ 7-Eleven กว่า 14,000 สาขาทั่วไทย รวมถึงธุรกิจค้าส่ง-ค้าปลีก Makro และ Lotus’s',
    leadership: 'ก่อตั้งในเครือเจริญโภคภัณฑ์ (ธนินท์ เจียรวนนท์) ปัจจุบันมี คุณยุทธศักดิ์ ภูมิสุรกุล เป็น CEO',
    strength: 'ทำเลสาขาครอบคลุมทุกชุมชนทั่วประเทศและระบบโลจิสติกส์สินค้าอาหารพร้อมทานที่แข็งแกร่งมาก',
  },
  'SCB.BK': {
    business: 'กลุ่มบริษัทแม่ SCBX ที่ดูแลธนาคารไทยพาณิชย์ รวมถึงธุรกิจสินเชื่อดิจิทัล การลงทุน และเทคโนโลยีการเงิน',
    leadership: 'ก่อตั้งเป็นธนาคารแห่งแรกของไทย ปัจจุบันบริหารโดย คุณอาทิตย์ นันทวิทยา (CEO SCBX)',
    strength: 'ปรับโครงสร้างสู่องค์กร FinTech เต็มตัว เพิ่มความคล่องตัวในการขยายธุรกิจสินเชื่อดอกเบี้ยสูงและบริการดิจิทัล',
  },
  TSM: {
    business: 'โรงงานรับจ้างผลิตชิปเซมิคอนดักเตอร์ (Foundry) อันดับหนึ่งของโลก ผลิตชิปให้ Apple, NVIDIA, AMD และ Qualcomm',
    leadership: 'ก่อตั้งโดย Dr. Morris Chang ปัจจุบันบริหารโดย Dr. C.C. Wei (Chairman & CEO)',
    strength: 'ครองความเป็นผู้นำเทคโนโลยีการผลิตชิปขนาดเล็กที่สุด (3nm, 2nm) ด้วยส่วนแบ่งตลาดชิปล้ำสมัยเกือบทั้งหมด',
  },
  ASML: {
    business: 'ผู้ผลิตเครื่องฉายแสง EUV Lithography ที่จำเป็นต่อการผลิตชิปคอมพิวเตอร์ขนาดเล็กที่สุดในโลก',
    leadership: 'ก่อตั้งจากการร่วมทุนของ Philips และ ASM International ปัจจุบันบริหารโดย Christophe Fouquet (CEO)',
    strength: 'ผูกขาดเทคโนโลยีเครื่องจักร EUV แต่เพียงผู้เดียวในโลก ทำให้โรงงานชิปชั้นนำทุกแห่งต้องพึ่งพา',
  },
  SOFI: {
    business: 'แพลตฟอร์มการเงินดิจิทัลครบวงจรในสหรัฐฯ ทั้งสินเชื่อนักศึกษา สินเชื่อบ้าน บัญชีเงินฝาก และระบบ Core Banking',
    leadership: 'ก่อตั้งโดยกลุ่มศิษย์เก่า Stanford ปัจจุบันบริหารโดย Anthony Noto (CEO)',
    strength: 'มีใบอนุญาตธนาคารเต็มรูปแบบ ช่วยลดต้นทุนทางการเงินและขยายฐานสมาชิกวัยทำงานยุคใหม่ได้รวดเร็ว',
  },
  MARA: {
    business: 'บริษัทขุดเหมืองสินทรัพย์ดิจิทัล Bitcoin ขนาดใหญ่ที่สุดแห่งหนึ่งในสหรัฐฯ และลงทุนด้านโครงสร้างพื้นฐานพลังงาน',
    leadership: 'บริหารโดย Fred Thiel (Chairman & CEO)',
    strength: 'มีกำลังขุด (Hash Rate) สูงระดับแนวหน้าและถือครอง Bitcoin สำรองในงบดุลจำนวนมาก',
  },
  INTC: {
    business: 'ออกแบบและผลิตชิปประมวลผล PC และเซิร์ฟเวอร์ รวมถึงขยายธุรกิจรับจ้างผลิตชิป Intel Foundry',
    leadership: 'ก่อตั้งโดย Gordon Moore และ Robert Noyce ปัจจุบันบริหารทีมโดยผู้บริหารระดับสูงและบอร์ด',
    strength: 'มีโรงงานผลิตในสหรัฐฯ และยุโรปที่ได้รับแรงหนุนจากกฎหมาย CHIPS Act เพื่อความมั่นคงด้านซัพพลายเชน',
  },
  AVGO: {
    business: 'ออกแบบชิปเครือข่ายความเร็วสูง ชิป AI แบบ Custom (ASIC) และเป็นเจ้าของซอฟต์แวร์โครงสร้างพื้นฐาน VMware',
    leadership: 'บริหารและสร้างการเติบโตโดย Hock Tan (President & CEO)',
    strength: 'มีความเชี่ยวชาญในการพัฒนาชิป AI เฉพาะทางให้บริษัทยักษ์ใหญ่และอัตรากำไรขั้นต้นสูงมาก',
  },
  ARM: {
    business: 'ออกแบบสถาปัตยกรรมชิปประหยัดพลังงานและขายลิขสิทธิ์ (IP) ให้ผู้ผลิตสมาร์ตโฟนและศูนย์ข้อมูลทั่วโลก',
    leadership: 'ก่อตั้งที่เมืองเคมบริดจ์ อังกฤษ ปัจจุบันบริหารโดย Rene Haas (CEO)',
    strength: 'ชิปสมาร์ตโฟนเกือบ 100% ทั่วโลกใช้สถาปัตยกรรม ARM และกำลังขยายเข้าสู่เซิร์ฟเวอร์ AI อย่างรวดเร็ว',
  },
  NFLX: {
    business: 'แพลตฟอร์มสตรีมมิงภาพยนตร์และซีรีส์อันดับหนึ่งของโลก สร้างรายได้จากค่าสมาชิกและแพ็กเกจมีโฆษณา',
    leadership: 'ก่อตั้งโดย Reed Hastings และ Marc Randolph ปัจจุบันมี Ted Sarandos และ Greg Peters เป็น Co-CEOs',
    strength: 'คลังคอนเทนต์ออริจินัลระดับโลกที่ดึงดูดผู้ชมทุกภาษา พร้อมอำนาจในการปรับราคาค่าสมาชิก',
  },
  COIN: {
    business: 'กระดานซื้อขายคริปโตเคอร์เรนซีและผู้รับฝากสินทรัพย์ดิจิทัล (Custodian) รายใหญ่ที่จดทะเบียนในสหรัฐฯ',
    leadership: 'ก่อตั้งและบริหารโดย Brian Armstrong (Co-founder & CEO)',
    strength: 'เป็นพันธมิตรรับฝากสินทรัพย์ให้กองทุน Bitcoin/Ethereum ETF รายใหญ่ส่วนใหญ่ของสหรัฐฯ',
  },
  UBER: {
    business: 'แพลตฟอร์มเรียกรถโดยสาร (Mobility), บริการส่งอาหาร Uber Eats และขนส่งสินค้าระดับโลก',
    leadership: 'ก่อตั้งโดย Garrett Camp และ Travis Kalanick ปัจจุบันบริหารโดย Dara Khosrowshahi (CEO)',
    strength: 'เอฟเฟกต์เครือข่ายขนาดใหญ่ที่สุดนอกประเทศจีน และพลิกกลับมาสร้างกระแสเงินสดอิสระได้แข็งแกร่ง',
  },
};

function makeFallbackProfile(ticker: string, name: string, market: string): CompanyProfileThai {
  if (PROFILE_DB[ticker]) return PROFILE_DB[ticker];
  const isThai = ticker.endsWith('.BK');
  if (isThai) {
    return {
      business: `${name} (${ticker}) ดำเนินธุรกิจหลักในตลาดหลักทรัพย์แห่งประเทศไทย (${market}) สร้างรายได้จากการให้บริการและผลิตภัณฑ์ชั้นนำในอุตสาหกรรม`,
      leadership: `บริหารงานโดยคณะกรรมการและผู้บริหารมืออาชีพของ ${name} ที่มุ่งเน้นการเติบโตอย่างยั่งยืน`,
      strength: 'มีฐานลูกค้าในประเทศที่มั่นคง กระแสเงินสดสม่ำเสมอ และมีบทบาทสำคัญในห่วงโซ่เศรษฐกิจไทย',
    };
  }
  return {
    business: `${name} (${ticker}) เป็นบริษัทจดทะเบียนที่มีปริมาณการซื้อขายสูงในตลาด ${market} ให้บริการผลิตภัณฑ์และโซลูชันเทคโนโลยี/พาณิชย์ระดับสากล`,
    leadership: `นำทัพโดยคณะผู้บริหารระดับสูงของ ${name} ที่มุ่งเน้นนวัตกรรมและการขยายตลาดโลก`,
    strength: 'มีสภาพคล่องการซื้อขายสูงมาก เป็นจุดสนใจของนักลงทุนสถาบันและรายย่อยทั่วโลก',
  };
}

interface RawSeed {
  ticker: string;
  name: string;
  market: string;
  currency: StockMeta['currency'];
  price: number;
  vol: number;
  chg: number;
  volatility: number;
  slope: number;
}

const US_SEEDS: RawSeed[] = [
  { ticker: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', currency: 'USD', price: 146.20, vol: 248500000, chg: 2.34, volatility: 0.029, slope: 0.0011 },
  { ticker: 'TSLA', name: 'Tesla, Inc.', market: 'NASDAQ', currency: 'USD', price: 342.85, vol: 118400000, chg: 1.85, volatility: 0.032, slope: 0.0005 },
  { ticker: 'PLTR', name: 'Palantir Technologies', market: 'NASDAQ', currency: 'USD', price: 66.40, vol: 94200000, chg: 3.62, volatility: 0.031, slope: 0.0012 },
  { ticker: 'ONDS', name: 'Ondas Holdings Inc.', market: 'NASDAQ', currency: 'USD', price: 2.48, vol: 88300000, chg: 6.44, volatility: 0.048, slope: 0.0003 },
  { ticker: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ', currency: 'USD', price: 234.90, vol: 64200000, chg: 0.72, volatility: 0.015, slope: 0.0005 },
  { ticker: 'AMD', name: 'Advanced Micro Devices', market: 'NASDAQ', currency: 'USD', price: 141.30, vol: 58900000, chg: -1.12, volatility: 0.027, slope: 0.0005 },
  { ticker: 'SOFI', name: 'SoFi Technologies', market: 'NASDAQ', currency: 'USD', price: 15.84, vol: 54700000, chg: 2.19, volatility: 0.034, slope: 0.0004 },
  { ticker: 'INTC', name: 'Intel Corporation', market: 'NASDAQ', currency: 'USD', price: 24.65, vol: 52100000, chg: -0.64, volatility: 0.026, slope: -0.0004 },
  { ticker: 'F', name: 'Ford Motor Company', market: 'NYSE', currency: 'USD', price: 11.12, vol: 49800000, chg: 0.45, volatility: 0.019, slope: 0.0001 },
  { ticker: 'MARA', name: 'MARA Holdings, Inc.', market: 'NASDAQ', currency: 'USD', price: 25.40, vol: 47300000, chg: 4.18, volatility: 0.046, slope: 0.0006 },
  { ticker: 'AMZN', name: 'Amazon.com, Inc.', market: 'NASDAQ', currency: 'USD', price: 210.50, vol: 44600000, chg: 1.05, volatility: 0.018, slope: 0.0006 },
  { ticker: 'LCID', name: 'Lucid Group, Inc.', market: 'NASDAQ', currency: 'USD', price: 2.34, vol: 43200000, chg: -2.09, volatility: 0.042, slope: -0.0008 },
  { ticker: 'SMCI', name: 'Super Micro Computer', market: 'NASDAQ', currency: 'USD', price: 39.80, vol: 41800000, chg: 3.11, volatility: 0.044, slope: 0.0008 },
  { ticker: 'RIVN', name: 'Rivian Automotive', market: 'NASDAQ', currency: 'USD', price: 11.75, vol: 39400000, chg: 1.38, volatility: 0.038, slope: -0.0005 },
  { ticker: 'NIO', name: 'NIO Inc. (ADR)', market: 'NYSE', currency: 'USD', price: 4.68, vol: 38200000, chg: -1.47, volatility: 0.037, slope: -0.0007 },
  { ticker: 'BAC', name: 'Bank of America Corp.', market: 'NYSE', currency: 'USD', price: 46.90, vol: 36900000, chg: 0.58, volatility: 0.015, slope: 0.0003 },
  { ticker: 'T', name: 'AT&T Inc.', market: 'NYSE', currency: 'USD', price: 23.15, vol: 35100000, chg: 0.30, volatility: 0.013, slope: 0.0002 },
  { ticker: 'PFE', name: 'Pfizer Inc.', market: 'NYSE', currency: 'USD', price: 26.10, vol: 34200000, chg: -0.38, volatility: 0.016, slope: -0.0003 },
  { ticker: 'SNAP', name: 'Snap Inc.', market: 'NYSE', currency: 'USD', price: 11.90, vol: 32500000, chg: 1.71, volatility: 0.036, slope: -0.0002 },
  { ticker: 'HOOD', name: 'Robinhood Markets', market: 'NASDAQ', currency: 'USD', price: 37.45, vol: 31800000, chg: 2.88, volatility: 0.035, slope: 0.0008 },
  { ticker: 'SOUN', name: 'SoundHound AI, Inc.', market: 'NASDAQ', currency: 'USD', price: 8.92, vol: 30900000, chg: 5.44, volatility: 0.050, slope: 0.0009 },
  { ticker: 'NU', name: 'Nu Holdings Ltd.', market: 'NYSE', currency: 'USD', price: 13.60, vol: 29400000, chg: 0.89, volatility: 0.025, slope: 0.0006 },
  { ticker: 'VALE', name: 'Vale S.A. (ADR)', market: 'NYSE', currency: 'USD', price: 10.45, vol: 28100000, chg: -0.57, volatility: 0.021, slope: -0.0001 },
  { ticker: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', currency: 'USD', price: 428.70, vol: 27400000, chg: 0.65, volatility: 0.014, slope: 0.0005 },
  { ticker: 'GOOGL', name: 'Alphabet Inc.', market: 'NASDAQ', currency: 'USD', price: 176.20, vol: 26900000, chg: 0.94, volatility: 0.017, slope: 0.0005 },
  { ticker: 'META', name: 'Meta Platforms, Inc.', market: 'NASDAQ', currency: 'USD', price: 584.10, vol: 25600000, chg: 1.42, volatility: 0.022, slope: 0.0008 },
  { ticker: 'RIOT', name: 'Riot Platforms, Inc.', market: 'NASDAQ', currency: 'USD', price: 13.85, vol: 24900000, chg: 3.21, volatility: 0.045, slope: 0.0003 },
  { ticker: 'CLSK', name: 'CleanSpark, Inc.', market: 'NASDAQ', currency: 'USD', price: 15.20, vol: 24100000, chg: 2.95, volatility: 0.044, slope: 0.0005 },
  { ticker: 'AAL', name: 'American Airlines', market: 'NASDAQ', currency: 'USD', price: 14.55, vol: 23700000, chg: -0.82, volatility: 0.025, slope: 0.0001 },
  { ticker: 'CCL', name: 'Carnival Corporation', market: 'NYSE', currency: 'USD', price: 24.80, vol: 22900000, chg: 1.14, volatility: 0.026, slope: 0.0004 },
  { ticker: 'AVGO', name: 'Broadcom Inc.', market: 'NASDAQ', currency: 'USD', price: 171.90, vol: 22100000, chg: 1.56, volatility: 0.021, slope: 0.0009 },
  { ticker: 'MU', name: 'Micron Technology', market: 'NASDAQ', currency: 'USD', price: 103.40, vol: 21500000, chg: -0.95, volatility: 0.026, slope: 0.0004 },
  { ticker: 'UBER', name: 'Uber Technologies', market: 'NYSE', currency: 'USD', price: 73.15, vol: 20800000, chg: 1.02, volatility: 0.022, slope: 0.0006 },
  { ticker: 'COIN', name: 'Coinbase Global, Inc.', market: 'NASDAQ', currency: 'USD', price: 306.50, vol: 20100000, chg: 4.12, volatility: 0.042, slope: 0.0007 },
  { ticker: 'RKLB', name: 'Rocket Lab USA, Inc.', market: 'NASDAQ', currency: 'USD', price: 22.90, vol: 19600000, chg: 4.85, volatility: 0.039, slope: 0.0010 },
  { ticker: 'IONQ', name: 'IonQ, Inc.', market: 'NYSE', currency: 'USD', price: 31.40, vol: 18900000, chg: 3.74, volatility: 0.045, slope: 0.0009 },
  { ticker: 'ASTS', name: 'AST SpaceMobile, Inc.', market: 'NASDAQ', currency: 'USD', price: 25.10, vol: 18200000, chg: 2.11, volatility: 0.043, slope: 0.0008 },
  { ticker: 'LUNR', name: 'Intuitive Machines', market: 'NASDAQ', currency: 'USD', price: 14.30, vol: 17500000, chg: 3.40, volatility: 0.046, slope: 0.0007 },
  { ticker: 'WBD', name: 'Warner Bros. Discovery', market: 'NASDAQ', currency: 'USD', price: 10.25, vol: 16800000, chg: -0.49, volatility: 0.027, slope: -0.0004 },
  { ticker: 'SIRI', name: 'Sirius XM Holdings', market: 'NASDAQ', currency: 'USD', price: 26.40, vol: 16100000, chg: 0.38, volatility: 0.020, slope: -0.0002 },
  { ticker: 'PYPL', name: 'PayPal Holdings, Inc.', market: 'NASDAQ', currency: 'USD', price: 87.60, vol: 15400000, chg: 1.18, volatility: 0.023, slope: 0.0001 },
  { ticker: 'SHOP', name: 'Shopify Inc.', market: 'NYSE', currency: 'USD', price: 112.40, vol: 14900000, chg: 2.04, volatility: 0.028, slope: 0.0005 },
  { ticker: 'ARM', name: 'Arm Holdings plc', market: 'NASDAQ', currency: 'USD', price: 144.80, vol: 14200000, chg: 1.75, volatility: 0.030, slope: 0.0008 },
  { ticker: 'ORCL', name: 'Oracle Corporation', market: 'NYSE', currency: 'USD', price: 186.25, vol: 13600000, chg: 0.91, volatility: 0.019, slope: 0.0007 },
  { ticker: 'QCOM', name: 'QUALCOMM Inc.', market: 'NASDAQ', currency: 'USD', price: 164.10, vol: 12900000, chg: -0.61, volatility: 0.021, slope: 0.0003 },
  { ticker: 'XYZ', name: 'Block, Inc.', market: 'NYSE', currency: 'USD', price: 89.30, vol: 12300000, chg: 1.62, volatility: 0.028, slope: 0.0002 },
  { ticker: 'DKNG', name: 'DraftKings Inc.', market: 'NASDAQ', currency: 'USD', price: 42.75, vol: 11800000, chg: 0.85, volatility: 0.029, slope: 0.0004 },
  { ticker: 'CRM', name: 'Salesforce, Inc.', market: 'NYSE', currency: 'USD', price: 331.40, vol: 11100000, chg: 0.54, volatility: 0.018, slope: 0.0004 },
  { ticker: 'ROKU', name: 'Roku, Inc.', market: 'NASDAQ', currency: 'USD', price: 76.20, vol: 10500000, chg: -1.15, volatility: 0.032, slope: -0.0002 },
  { ticker: 'NFLX', name: 'Netflix, Inc.', market: 'NASDAQ', currency: 'USD', price: 889.50, vol: 9800000, chg: 1.29, volatility: 0.021, slope: 0.0007 },
];

const GLOBAL_EXTRA_SEEDS: RawSeed[] = [
  { ticker: 'TSM', name: 'Taiwan Semiconductor (TSMC)', market: 'TWSE / NYSE', currency: 'USD', price: 194.30, vol: 31200000, chg: 1.64, volatility: 0.021, slope: 0.0007 },
  { ticker: '9988.HK', name: 'Alibaba Group Holding', market: 'HKEX', currency: 'HKD', price: 88.40, vol: 62500000, chg: 1.92, volatility: 0.026, slope: 0.0001 },
  { ticker: '0700.HK', name: 'Tencent Holdings Ltd.', market: 'HKEX', currency: 'HKD', price: 412.60, vol: 24800000, chg: 1.15, volatility: 0.022, slope: 0.0003 },
  { ticker: '7203.T', name: 'Toyota Motor Corporation', market: 'TSE Tokyo', currency: 'JPY', price: 2685.00, vol: 29400000, chg: 0.78, volatility: 0.016, slope: 0.0004 },
  { ticker: '005930.KS', name: 'Samsung Electronics Co.', market: 'KRX Seoul', currency: 'KRW', price: 58400, vol: 27900000, chg: -0.51, volatility: 0.017, slope: 0.0001 },
  { ticker: 'ASML', name: 'ASML Holding N.V.', market: 'Euronext / NASDAQ', currency: 'USD', price: 704.20, vol: 12100000, chg: 1.34, volatility: 0.022, slope: 0.0004 },
  { ticker: 'BDMS.BK', name: 'Bangkok Dusit Medical', market: 'SET Thailand', currency: 'THB', price: 27.50, vol: 68400000, chg: 0.92, volatility: 0.014, slope: 0.0002 },
  { ticker: 'PTT.BK', name: 'PTT Public Company', market: 'SET Thailand', currency: 'THB', price: 33.25, vol: 61900000, chg: 0.76, volatility: 0.013, slope: 0.0001 },
  { ticker: 'KBANK.BK', name: 'Kasikornbank PCL', market: 'SET Thailand', currency: 'THB', price: 152.50, vol: 28700000, chg: 1.33, volatility: 0.015, slope: 0.0002 },
  { ticker: 'DELTA.BK', name: 'Delta Electronics (Thailand)', market: 'SET Thailand', currency: 'THB', price: 148.00, vol: 26400000, chg: 2.42, volatility: 0.027, slope: 0.0009 },
  { ticker: 'ADVANC.BK', name: 'Advanced Info Service', market: 'SET Thailand', currency: 'THB', price: 284.00, vol: 19200000, chg: 0.71, volatility: 0.013, slope: 0.0004 },
  { ticker: 'AOT.BK', name: 'Airports of Thailand PCL', market: 'SET Thailand', currency: 'THB', price: 61.25, vol: 34500000, chg: -0.41, volatility: 0.015, slope: 0.0001 },
  { ticker: 'CPALL.BK', name: 'CP ALL Public Company', market: 'SET Thailand', currency: 'THB', price: 64.50, vol: 31800000, chg: 0.78, volatility: 0.014, slope: 0.0002 },
  { ticker: 'SCB.BK', name: 'SCB X Public Company', market: 'SET Thailand', currency: 'THB', price: 116.50, vol: 22100000, chg: 0.87, volatility: 0.014, slope: 0.0002 },
  { ticker: 'BABA', name: 'Alibaba Group (NYSE ADR)', market: 'NYSE', currency: 'USD', price: 89.70, vol: 25400000, chg: 1.47, volatility: 0.026, slope: 0.0001 },
  { ticker: 'SONY', name: 'Sony Group Corporation', market: 'TSE / NYSE', currency: 'USD', price: 19.85, vol: 18400000, chg: 1.12, volatility: 0.017, slope: 0.0003 },
  { ticker: 'SAP', name: 'SAP SE', market: 'XETRA / NYSE', currency: 'USD', price: 242.10, vol: 11200000, chg: 0.88, volatility: 0.015, slope: 0.0006 },
  { ticker: 'NVO', name: 'Novo Nordisk A/S', market: 'OMX / NYSE', currency: 'USD', price: 108.40, vol: 14700000, chg: -0.74, volatility: 0.019, slope: 0.0006 },
  { ticker: 'SHEL', name: 'Shell plc', market: 'LSE / NYSE', currency: 'USD', price: 66.20, vol: 13400000, chg: 0.46, volatility: 0.015, slope: 0.0003 },
  { ticker: 'HSBC', name: 'HSBC Holdings plc', market: 'LSE / HKEX', currency: 'USD', price: 47.90, vol: 16200000, chg: 0.63, volatility: 0.014, slope: 0.0003 },
];

function toStockMeta(seed: RawSeed, rank: number): StockMeta {
  return {
    rank,
    ticker: seed.ticker,
    name: seed.name,
    market: seed.market,
    currency: seed.currency,
    currentPrice: seed.price,
    latestVolume: seed.vol,
    changePct: seed.chg,
    volatility: seed.volatility,
    trendSlope: seed.slope,
    profile: makeFallbackProfile(seed.ticker, seed.name, seed.market),
  };
}

export const US_TOP_50: StockMeta[] = US_SEEDS.map((seed, idx) => toStockMeta(seed, idx + 1));

// Combine global leaders + highest-volume US stocks sorted by latest volume descending, strictly 50 items
const combinedGlobalMap = new Map<string, RawSeed>();
for (const s of [...GLOBAL_EXTRA_SEEDS, ...US_SEEDS]) {
  if (!combinedGlobalMap.has(s.ticker)) {
    combinedGlobalMap.set(s.ticker, s);
  }
}

export const GLOBAL_TOP_50: StockMeta[] = Array.from(combinedGlobalMap.values())
  .sort((a, b) => b.vol - a.vol)
  .slice(0, 50)
  .map((seed, idx) => toStockMeta(seed, idx + 1));

// Lookup map for instant access
const STOCK_MAP = new Map<string, StockMeta>();
for (const s of [...GLOBAL_TOP_50, ...US_TOP_50]) {
  STOCK_MAP.set(s.ticker.toUpperCase(), s);
}

// Deterministic seeded PRNG (Mulberry32)
function hashTicker(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function registerLiveStockMeta(items: StockMeta[]): void {
  for (const item of items) {
    const ticker = item.ticker.trim().toUpperCase();
    if (!ticker) continue;
    STOCK_MAP.set(ticker, item);
  }
}

export function mergeLiveTop50Items(
  rawItems: Array<{
    rank?: number;
    ticker: string;
    name?: string;
    market?: string;
    currency?: string;
    currentPrice?: number;
    latestVolume?: number;
    changePct?: number;
  }>
): StockMeta[] {
  return rawItems.map((raw, idx) => {
    const ticker = raw.ticker.trim().toUpperCase();
    const base = getOrBuildStockMeta(ticker);
    const name = raw.name?.trim() || base.name;
    const market = raw.market?.trim() || base.market;
    const currency = raw.currency?.trim() || base.currency;
    const currentPrice =
      typeof raw.currentPrice === 'number' && Number.isFinite(raw.currentPrice) && raw.currentPrice > 0
        ? raw.currentPrice
        : base.currentPrice;
    const latestVolume =
      typeof raw.latestVolume === 'number' && Number.isFinite(raw.latestVolume) && raw.latestVolume >= 0
        ? raw.latestVolume
        : base.latestVolume;
    const changePct =
      typeof raw.changePct === 'number' && Number.isFinite(raw.changePct)
        ? raw.changePct
        : base.changePct;

    return {
      ...base,
      rank: typeof raw.rank === 'number' ? raw.rank : idx + 1,
      ticker,
      name,
      market,
      currency,
      currentPrice,
      latestVolume,
      changePct,
      profile: makeFallbackProfile(ticker, name, market),
    };
  });
}

export function getOrBuildStockMeta(tickerInput: string): StockMeta {
  const ticker = tickerInput.trim().toUpperCase();
  const existing = STOCK_MAP.get(ticker);
  if (existing) return existing;

  const rand = mulberry32(hashTicker(ticker));
  const isThai = ticker.endsWith('.BK');
  const isHk = ticker.endsWith('.HK');
  const isJp = ticker.endsWith('.T');
  const currency: StockMeta['currency'] = isThai ? 'THB' : isHk ? 'HKD' : isJp ? 'JPY' : 'USD';
  const market = isThai ? 'SET Thailand' : isHk ? 'HKEX' : isJp ? 'TSE Tokyo' : 'US Equity';
  const basePrice = isThai ? 15 + rand() * 140 : 12 + rand() * 240;
  const vol = Math.round(5_000_000 + rand() * 45_000_000);
  const chg = Number(((rand() - 0.47) * 5.2).toFixed(2));
  const name = `${ticker.replace(/\.(BK|HK|T|KS)$/i, '')} Holdings`;

  return {
    ticker,
    name,
    market,
    currency,
    currentPrice: Number(basePrice.toFixed(2)),
    latestVolume: vol,
    changePct: chg,
    volatility: 0.022 + rand() * 0.018,
    trendSlope: (rand() - 0.35) * 0.0009,
    profile: makeFallbackProfile(ticker, name, market),
  };
}

export function generate5YearHistory(meta: StockMeta): DailyBar[] {
  const rand = mulberry32(hashTicker(meta.ticker));
  const bars: DailyBar[] = [];

  // Walk backwards from TODAY_ANCHOR (2026-11-26) for ~1,305 trading days (5 years)
  const tradingDates: string[] = [];
  const cursor = new Date(TODAY_ANCHOR);
  for (let i = 0; i < 1826; i++) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      tradingDates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  tradingDates.reverse();

  // Generate raw multiplicative path forward, then scale so final close equals meta.currentPrice
  const n = tradingDates.length;
  const rawPrices: number[] = new Array(n);
  let p = 100;
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;

  for (let i = 0; i < n; i++) {
    const t = i / n;
    const cycle = Math.sin(t * Math.PI * 4.5 + phase1) * 0.0022 + Math.cos(t * Math.PI * 10 + phase2) * 0.0014;
    const shock = (rand() - 0.495) * meta.volatility * 1.35;
    p = p * Math.exp(meta.trendSlope + cycle + shock);
    p = Math.max(p, 5);
    rawPrices[i] = p;
  }

  const finalRaw = rawPrices[n - 1];
  const scale = meta.currentPrice / finalRaw;

  let prevClose = Number(Math.max(0.1, rawPrices[0] * scale).toFixed(2));
  for (let i = 0; i < n; i++) {
    const close = Number(Math.max(0.1, rawPrices[i] * scale).toFixed(2));
    const overnightGap = (rand() - 0.5) * meta.volatility * 0.45 * prevClose;
    const open = Number(Math.max(0.05, prevClose + overnightGap).toFixed(2));
    const spread = Math.max(Math.abs(close - open), close * (0.006 + rand() * meta.volatility * 0.85));
    const high = Number((Math.max(open, close) + spread * (0.25 + rand() * 0.55)).toFixed(2));
    const low = Number(Math.max(0.05, Math.min(open, close) - spread * (0.25 + rand() * 0.55)).toFixed(2));
    const volume =
      i === n - 1
        ? meta.latestVolume
        : Math.max(100_000, Math.round(meta.latestVolume * (0.62 + rand() * 0.85)));

    bars.push({
      date: tradingDates[i],
      open,
      close,
      high,
      low,
      volume,
    });
    prevClose = close;
  }

  return bars;
}

export function buildFallbackStockData(tickerInput: string): StockSeriesData {
  const meta = getOrBuildStockMeta(tickerInput);
  return {
    ...meta,
    history: generate5YearHistory(meta),
    isLive: false,
  };
}
