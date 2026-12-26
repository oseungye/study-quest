// 홈 화면에 앱처럼 설치하기. 설치 창을 띄울 수 있으면 바로 띄우고, 아니면 휴대폰에 맞는 순서를 알려 준다.
{
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const steps = /KAKAOTALK/i.test(ua) ? ['카톡 화면의 메뉴에서 <b>다른 브라우저로 열기</b>를 눌러요.', '열린 화면 맨 아래에서 <b>홈 화면에 설치하기</b>를 다시 눌러요.']
    : ios ? ['사파리에서 <b>공유 버튼</b>(네모에서 화살표가 올라가는 모양)을 눌러요.', '목록을 내려 <b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 눌러요.', '새로 생긴 날개 아이콘으로 열고 초대 코드를 한 번 더 넣어요.']
    : /SamsungBrowser/.test(ua) ? ['오른쪽 아래 <b>메뉴</b>(가로줄 세 개)를 눌러요.', '<b>현재 페이지 추가</b>를 누르고 <b>홈 화면</b>을 골라요.', '새로 생긴 날개 아이콘으로 열어요.']
    : /Android/.test(ua) ? ['오른쪽 위 <b>메뉴</b>(점 세 개)를 눌러요.', '<b>홈 화면에 추가</b>나 <b>앱 설치</b>를 눌러요.', '새로 생긴 날개 아이콘으로 열어요.']
    : ['주소창 오른쪽의 <b>설치</b> 아이콘을 눌러요.', '아이콘이 없으면 휴대폰에서 이 사이트를 열어 설치해 주세요.'];
  let ask = null;
  const button = document.createElement('button');
  button.className = 'text'; button.id = 'install'; button.textContent = '홈 화면에 설치하기';
  button.onclick = async () => {
    if (ask) { const p = ask; ask = null; p.prompt(); if ((await p.userChoice).outcome === 'accepted') button.remove(); return; }
    let code = ''; try { code = localStorage.getItem('sq-code') || ''; } catch {}
    const box = document.getElementById('dlg');
    box.innerHTML = `<div class="post"><h2>홈 화면에 설치하기</h2><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>${ios && code ? '<p class="mute">설치하기 전에 내 초대 코드를 복사해 두면 편해요.</p>' : ''}<div class="submit"><button class="text" data-act="close">닫기</button>${ios && code ? '<button class="main" id="mycode">내 초대 코드 복사</button>' : ''}</div></div>`;
    const copy = document.getElementById('mycode');
    if (copy) copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = '복사했어요'; } catch { copy.textContent = code; } };
    if (!box.open) box.showModal();
  };
  if (!installed) document.querySelector('footer').append(button);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => button.remove());
}
