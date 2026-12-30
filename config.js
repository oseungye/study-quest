// local: 기록을 이 기기의 브라우저에만 저장합니다. 끄면 아래 Supabase를 함께 쓰는 저장소로 되돌아갑니다.
// Supabase 주소는 예전 기록을 가져올 때만 씁니다. publishable key는 공개되어도 되는 키이고, 데이터는 초대 코드로만 열립니다.
window.SQ_CONFIG = {
  local: true,
  supabaseUrl: "https://qidaaofhfqliwtnqipkp.supabase.co",
  supabaseKey: "sb_publishable_eHYYDHSkRHyE7dGkMyVX7Q_FADlbe5C"
};
