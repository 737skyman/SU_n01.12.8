/**
 * 대학교 목록 (4년제 중심).
 *
 * 형식: '학교이름|메일도메인(여러 개면 쉼표)|지역'
 * - 서울·경기·인천 학교는 가입 화면에 바로 보입니다.
 * - 나머지 지역 학교는 돋보기 검색으로 찾습니다.
 *
 * [가정] 메일 도메인은 알려진 값을 넣었고, 확실하지 않은 학교는 비워 두었습니다.
 * 비워 둔 학교는 .ac.kr 또는 .edu 로 끝나는 메일이면 통과시킵니다.
 * 실제 서비스 전에 학교별 학생 메일 도메인을 꼭 확인해야 합니다.
 */
const RAW = `
서울대학교|snu.ac.kr|서울
연세대학교|yonsei.ac.kr|서울
고려대학교|korea.ac.kr|서울
서강대학교|sogang.ac.kr|서울
성균관대학교|skku.edu|서울
한양대학교|hanyang.ac.kr|서울
중앙대학교|cau.ac.kr|서울
경희대학교|khu.ac.kr|서울
한국외국어대학교|hufs.ac.kr|서울
서울시립대학교|uos.ac.kr|서울
건국대학교|konkuk.ac.kr|서울
동국대학교|dongguk.edu,dgu.ac.kr|서울
홍익대학교|hongik.ac.kr|서울
국민대학교|kookmin.ac.kr|서울
숭실대학교|ssu.ac.kr,soongsil.ac.kr|서울
세종대학교|sejong.ac.kr|서울
광운대학교|kw.ac.kr|서울
명지대학교|mju.ac.kr|서울
상명대학교||서울
가톨릭대학교|catholic.ac.kr|서울
이화여자대학교|ewha.ac.kr,ewhain.net|서울
숙명여자대학교|sookmyung.ac.kr|서울
성신여자대학교|sungshin.ac.kr|서울
동덕여자대학교|dongduk.ac.kr|서울
덕성여자대학교|duksung.ac.kr|서울
서울여자대학교|swu.ac.kr|서울
삼육대학교|syu.ac.kr|서울
서경대학교|skuniv.ac.kr|서울
한성대학교|hansung.ac.kr|서울
서울과학기술대학교|seoultech.ac.kr|서울
한국체육대학교|knsu.ac.kr|서울
한국예술종합학교|karts.ac.kr|서울
서울교육대학교|snue.ac.kr|서울
성공회대학교|skhu.ac.kr|서울
총신대학교|chongshin.ac.kr|서울
추계예술대학교|chugye.ac.kr|서울
감리교신학대학교||서울
장로회신학대학교||서울
서울기독대학교||서울
서울한영대학교||서울
KC대학교||서울
아주대학교|ajou.ac.kr|경기
가천대학교|gachon.ac.kr|경기
경기대학교|kyonggi.ac.kr|경기
단국대학교|dankook.ac.kr|경기
한국항공대학교|kau.kr|경기
한국공학대학교|tukorea.ac.kr|경기
강남대학교|kangnam.ac.kr|경기
수원대학교|suwon.ac.kr|경기
용인대학교|yongin.ac.kr|경기
한신대학교|hs.ac.kr|경기
평택대학교|ptu.ac.kr|경기
대진대학교|daejin.ac.kr|경기
차의과학대학교|cha.ac.kr|경기
한경국립대학교|hknu.ac.kr|경기
을지대학교|eulji.ac.kr|경기
성결대학교|sungkyul.ac.kr|경기
안양대학교|anyang.ac.kr|경기
한세대학교|hansei.ac.kr|경기
서울신학대학교|stu.ac.kr|경기
신한대학교||경기
경동대학교||경기
협성대학교||경기
칼빈대학교||경기
루터대학교||경기
중부대학교||경기
아세아연합신학대학교||경기
수원가톨릭대학교||경기
한국에너지공과대학교||전남
인하대학교|inha.ac.kr,inha.edu|인천
인천대학교|inu.ac.kr|인천
경인교육대학교|ginue.ac.kr|인천
인천가톨릭대학교||인천
청운대학교||인천
KAIST|kaist.ac.kr|대전
충남대학교|cnu.ac.kr|대전
한밭대학교|hanbat.ac.kr|대전
한남대학교|hannam.ac.kr|대전
배재대학교|pcu.ac.kr|대전
목원대학교|mokwon.ac.kr|대전
대전대학교||대전
우송대학교||대전
을지대학교(대전)|eulji.ac.kr|대전
충북대학교|chungbuk.ac.kr|충북
청주대학교|cju.ac.kr|충북
서원대학교||충북
한국교원대학교|knue.ac.kr|충북
한국교통대학교|ut.ac.kr|충북
세명대학교||충북
건국대학교(글로컬)|kku.ac.kr|충북
공주대학교|kongju.ac.kr|충남
순천향대학교|sch.ac.kr|충남
한국기술교육대학교|koreatech.ac.kr|충남
선문대학교|sunmoon.ac.kr|충남
호서대학교||충남
백석대학교||충남
남서울대학교||충남
나사렛대학교||충남
건양대학교||충남
상명대학교(천안)||충남
단국대학교(천안)|dankook.ac.kr|충남
고려대학교(세종)|korea.ac.kr|세종
홍익대학교(세종)|hongik.ac.kr|세종
강원대학교|kangwon.ac.kr|강원
강릉원주대학교|gwnu.ac.kr|강원
한림대학교|hallym.ac.kr|강원
연세대학교(미래)|yonsei.ac.kr|강원
상지대학교||강원
가톨릭관동대학교||강원
한라대학교||강원
경북대학교|knu.ac.kr|대구
계명대학교|kmu.ac.kr|대구
영남대학교|yu.ac.kr|경북
대구대학교|daegu.ac.kr|경북
대구가톨릭대학교|cu.ac.kr|경북
POSTECH|postech.ac.kr|경북
DGIST|dgist.ac.kr|대구
금오공과대학교|kumoh.ac.kr|경북
안동대학교||경북
경일대학교||경북
한동대학교|handong.edu|경북
대구교육대학교||대구
부산대학교|pusan.ac.kr|부산
부경대학교|pknu.ac.kr|부산
동아대학교|donga.ac.kr|부산
한국해양대학교|kmou.ac.kr|부산
경성대학교|ks.ac.kr|부산
동의대학교|deu.ac.kr|부산
부산외국어대학교|bufs.ac.kr|부산
신라대학교||부산
동서대학교||부산
부산교육대학교||부산
울산대학교|ulsan.ac.kr|울산
UNIST|unist.ac.kr|울산
경상국립대학교|gnu.ac.kr|경남
창원대학교|changwon.ac.kr|경남
경남대학교|kyungnam.ac.kr|경남
인제대학교|inje.ac.kr|경남
전남대학교|jnu.ac.kr|광주
조선대학교|chosun.ac.kr|광주
GIST|gist.ac.kr|광주
광주대학교||광주
호남대학교||광주
광주교육대학교||광주
목포대학교||전남
순천대학교||전남
동신대학교||전남
전북대학교|jbnu.ac.kr|전북
원광대학교|wku.ac.kr|전북
전주대학교|jj.ac.kr|전북
군산대학교|kunsan.ac.kr|전북
우석대학교||전북
제주대학교|jejunu.ac.kr|제주
제주국제대학교||제주
`

export interface School {
  name: string
  domains: string[] // 비어 있으면 .ac.kr / .edu 아무거나 허용
  region: string
}

export const ALL_SCHOOLS: School[] = RAW.trim()
  .split('\n')
  .map((line) => {
    const [name, d, region] = line.split('|')
    return { name, domains: d ? d.split(',') : [], region }
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'ko')) // 가나다 순

/** 수도권(서울·경기·인천): 가입 화면에 바로 보여 줄 학교들 */
export const CAPITAL_REGIONS = ['서울', '경기', '인천']

export const schoolByName = (name: string) => ALL_SCHOOLS.find((s) => s.name === name)

/** 학과 자동완성용 목록 (자주 있는 학과 이름) */
export const DEPARTMENTS = `
경영학과 경제학과 회계학과 무역학과 국제통상학과 금융학과 경영정보학과 관광경영학과 호텔경영학과
행정학과 정치외교학과 사회학과 심리학과 사회복지학과 미디어커뮤니케이션학과 신문방송학과 광고홍보학과 문헌정보학과 법학과 경찰행정학과 부동산학과 소비자학과 아동학과
국어국문학과 영어영문학과 중어중문학과 일어일문학과 불어불문학과 독어독문학과 노어노문학과 서어서문학과 사학과 철학과 고고미술사학과 문화인류학과 언어학과 종교학과
수학과 통계학과 물리학과 화학과 생명과학과 지구과학과 천문우주학과 대기과학과
컴퓨터공학과 소프트웨어학과 인공지능학과 데이터사이언스학과 정보보호학과 전자공학과 전기공학과 기계공학과 산업공학과 화학공학과 신소재공학과 건축학과 건축공학과 토목공학과 환경공학과 항공우주공학과 조선해양공학과 원자력공학과 생명공학과 바이오의공학과 반도체공학과 에너지공학과 도시공학과 교통공학과
의예과 의학과 치의예과 치의학과 한의예과 한의학과 약학과 간호학과 수의예과 물리치료학과 작업치료학과 임상병리학과 방사선학과 치위생학과 보건행정학과 식품영양학과 응급구조학과
국어교육과 영어교육과 수학교육과 사회교육과 역사교육과 과학교육과 체육교육과 교육학과 유아교육과 초등교육과 특수교육과
시각디자인학과 산업디자인학과 패션디자인학과 실내디자인학과 서양화과 동양화과 조소과 공예과 영상학과 연극영화과 실용음악과 성악과 피아노과 작곡과 무용과
체육학과 스포츠과학과 생활체육학과 경호학과
식품공학과 농업경제학과 원예학과 산림학과 동물자원학과 조경학과 의류학과 주거학과
`.trim().split(/\s+/)
