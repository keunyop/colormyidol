# ColorMyIdol 운영 연결

## 현재 인프라

Vercel 팀 `kevins-projects-e2dcc34c`의 `colormyidol` 프로젝트를 사용한다. 미리보기는 네 개의 가상 스튜디오 샘플을 제공하고 검색 색인을 차단한다. 실존 연예인 참고 자료와 예전 로컬 카탈로그는 배포 대상에서 제외한다.

Supabase는 Rubricheck 프로젝트 `kcuuzhrciphqebuvnbld`의 전용 `colormyidol` 스키마를 사용한다. 이 스키마는 호스팅 DB와 Data API에 반영되어 있다. 공유 DB에 reset을 실행하거나 이 저장소의 Auth 설정을 프로젝트 전체에 push하지 않는다. 다음 변경도 `colormyidol` 전용 마이그레이션만 적용한다.

2026-11-30에 연결 여유가 더 컸던 Rubricheck로 전환했다. 전환 당시 Quizeey의 ColorMyIdol 스키마에 계정, 작품, 결제 데이터가 없었으며, 기존 스키마는 보관 중이다. Rubricheck에서 ColorMyIdol 테이블 14개의 RLS를 확인했다. 공개 키로 카탈로그 조회는 HTTP 200, 비공개 `creations` 조회는 HTTP 401이었다. 기존 `public` API도 응답을 확인했다. ColorMyIdol은 Rubricheck와 Auth 사용자 디렉터리, 이메일 설정, 연결 한도와 컴퓨트를 공유한다. 도안의 이미지와 PDF는 AWS에 저장한다.

운영 중에는 Supabase에서 피크 연결 수, CPU, 메모리와 쿼리 지연을 확인한다. 이전 시 스키마와 해당 앱의 사용자 UUID 참조, S3 키, Stripe 구독·구매 기록을 함께 보존한다.

## 운영 환경변수와 계정

운영용 Vercel 환경에 Rubricheck의 Supabase URL과 공개 키, 무작위 요청 제한용 비밀값, `SUPABASE_SECRET_KEY`를 등록했다. 서버 키는 Production의 Sensitive 항목으로 등록된 것을 확인했다. 실제 서버 요청 검증은 첫 배포 이후 진행한다.

Vercel 프로젝트 Settings → Environment Variables에서 Production 범위를 선택한다. 실제 비밀값은 저장소나 메신저에 올리지 않는다.

| 서비스 | 설정 |
| --- | --- |
| 사이트 | 실제 HTTPS 도메인의 `SITE_URL`, `CONTACT_EMAIL`, `OPERATOR_NAME`, `DEMO_MODE=false` |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, 서버 전용 `SUPABASE_SECRET_KEY`, 무작위 `RATE_LIMIT_SECRET` |
| AWS | `AWS_S3_BUCKET`, `AWS_REGION`, 서버용 AWS SDK 자격증명. 앱 전용 비공개 버킷에 Block Public Access 네 옵션을 켜고, 런타임에는 해당 버킷의 객체 읽기·쓰기 권한을 준다. 출시 검사 계정은 버킷 공개 차단 설정 조회 권한도 필요하다. |
| AI 변환 | 서버 전용 `OPENAI_API_KEY`, 계정에서 이미지 편집 가능한 `IMAGE_MODEL`, `IMAGE_QUALITY`, `IMAGE_SIZE` |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, 일회성 가격 `STRIPE_POINTS_PRICE_ID`, 정기 가격 `STRIPE_SUBSCRIPTION_PRICE_ID`, 팩당 수량 `STRIPE_PACK_POINTS` |
| Google | `GA4_MEASUREMENT_ID`, `GOOGLE_SITE_VERIFICATION`, 승인받은 `ADSENSE_CLIENT_ID`, `ADSENSE_SLOT_ID`, `ADS_ENABLED=true` |

Supabase에서 앱용 서버 키를 별도 이름으로 발급한다. Supabase의 프로젝트 서버 키는 RLS를 우회하며 다른 앱의 스키마에도 접근할 수 있으므로 Vercel 서버와 신뢰하는 운영 기기에만 저장한다. 이 앱의 클라이언트는 DB 스키마와 세션 쿠키 이름을 지정한다. 공유 Auth의 기존 URL과 이메일 설정을 보존하면서 ColorMyIdol의 정확한 `https://도메인/account`를 허용 리디렉션에 추가하고, 이메일 가입·확인·로그인을 실제 주소로 검증한다.

Stripe 연결을 보류하면 구매 버튼은 열리지 않는다. 연결 시 Stripe 샌드박스에서 상품·가격을 만들고 고객 포털에서 구독 취소를 허용한다. 웹훅 URL은 `/api/billing/webhook`이다. 이벤트는 `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`를 등록한다. 포인트 지급과 재전송 중복 방지, 구독 해지 후 만료, 승인된 계정의 실결제 전환을 순서대로 검증한다. 환불·분쟁에 따른 포인트 회수는 운영자가 조정한다.

Google Search Console에서 도메인 소유권을 확인하고 `/sitemap.xml`을 제출한다. GA4는 페이지 경로만 직접 전송하도록 구성했으므로 데이터 스트림의 향상된 측정에서 자동 페이지 조회·양식·사이트 검색 수집을 끈다. AdSense에서 사이트 승인과 해당 지역의 Google 인증 CMP 메시지 설정을 마친 뒤 수동 광고 단위를 켠다. 웹앱은 선택 동의 후 스크립트를 불러오고 `/ads.txt`를 제공한다. 키 등록 후에는 재배포하고 실제 GA4 Realtime과 광고 계정에서 수신 상태를 확인한다.

## 운영 샘플 게시 및 검증

1. 가입한 운영자 UUID만 `colormyidol.admin_users(user_id)`에 추가한다. Studio의 관리자 권한은 DB에서 매번 확인한다.
2. 운영 환경과 동일한 설정을 신뢰하는 기기의 `.env.local`에 넣고 `npm run seed:supabase`를 실행한다. 스크립트가 `content/studio-catalog.json`의 네 작품을 AWS에 준비하고 Supabase에 비공개 초안으로 등록한다.
3. `/admin`에서 권리와 인쇄 품질을 확인해 공개한다. 추가 도안은 원본·컬러 예시·선화를 업로드하고 사진 공개 가능 여부를 기록한다. 자체 편집용 작업 대기열은 `npm run worker -- --once`로 처리한다.
4. `npm run check:launch`를 실행하고 미리보기에서 비회원 PDF, 계정 가입, 사진 변환, 비공개 링크의 다른 계정 접근 거부, 공개 철회, 구독과 포인트를 확인한다. 도메인 연결과 최종 공개는 이 확인 후 진행한다.
