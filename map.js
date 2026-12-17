'use strict';
(async () => {
  const mode=new URLSearchParams(window.location.search).get('mode');
  if(mode==='inspection'||mode==='report'){document.getElementById('mapTaskTitle').textContent=mode==='inspection'?'소화기 점검':'고장·이상 신고';const help=document.getElementById('mapTaskHelp');help.hidden=false;help.textContent=mode==='inspection'?'① 소화기 지점을 누르세요 → ② 점검하기 → ③ 현재 위치 확인 후 점검 기록':'① 소화기 지점을 누르세요 → ② 이상 신고하기 → ③ 문제를 적고 접수';}
  const locationSearch=()=>window.location.search;
  let requestedPointShown=false;
  const status = document.getElementById('mapStatus');
  if (!window.L) { status.textContent = '지도를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.'; return; }
  const offices = [
  {
    "name": "영종소방서",
    "address": "인천 영종구 제2터미널대로 268",
    "latitude": 37.4868652,
    "longitude": 126.4155086,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050100"
  },
  {
    "name": "북도119지역대",
    "address": "인천 옹진군 북도면 신도로 164",
    "latitude": 37.5230695,
    "longitude": 126.4337603,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050200"
  },
  {
    "name": "장봉119지역대",
    "address": "인천 옹진군 북도면 장봉로 566",
    "latitude": 37.5346423,
    "longitude": 126.3369198,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050300"
  },
  {
    "name": "운서119안전센터",
    "address": "인천 영종구 흰바위로27번길 16",
    "latitude": 37.4937194,
    "longitude": 126.4884046,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050400"
  },
  {
    "name": "운남119안전센터",
    "address": "인천 영종구 운남로 116",
    "latitude": 37.4880379,
    "longitude": 126.5332961,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050500"
  },
  {
    "name": "용유119안전센터",
    "address": "인천 영종구 용유서로128번길 1",
    "latitude": 37.4485363,
    "longitude": 126.3939507,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050600"
  },
  {
    "name": "무의119지역대",
    "address": "인천 영종구 대무의로 310-11",
    "latitude": 37.3896135,
    "longitude": 126.4255873,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050700"
  },
  {
    "name": "영종119구조대",
    "address": "인천 영종구 인천대교고속도로 3-1",
    "latitude": 37.4717478,
    "longitude": 126.5127597,
    "source": "https://www.incheon.go.kr/119yeongjong/119yeongjong050800"
  }
];
  const station = [offices[0].latitude,offices[0].longitude];
  const map = L.map('installationMap').setView(station,13);

  let popupAnchorFrame=0,selectedPopup=null,popupAnchorTimer=0;
  window.addEventListener('scroll',()=>{clearTimeout(popupAnchorTimer);popupAnchorTimer=setTimeout(()=>{if(selectedPopup?.isOpen())positionSelectedPopup(selectedPopup);},120);},{passive:true});
  window.addEventListener('resize',()=>{if(selectedPopup?.isOpen())positionSelectedPopup(selectedPopup);});
  function positionSelectedPopup(popup){
    if(!popup.isOpen())return;
    const rect=map.getContainer().getBoundingClientRect();
    const visibleTop=Math.max(0,-rect.top);
    const visibleBottom=Math.min(rect.height,window.innerHeight-rect.top);
    if(visibleBottom<=visibleTop)return;
    const targetY=visibleTop+(visibleBottom-visibleTop)*0.6;
    popup.options.autoPan=false;
    popup.options.maxHeight=Math.max(80,Math.floor(targetY-visibleTop-55));
    popup.update();
    const point=map.latLngToContainerPoint(popup.getLatLng());
    map.panBy([point.x-map.getSize().x/2,point.y-targetY],{animate:false});
    const content=popup.getElement()?.querySelector('.leaflet-popup-content');
    if(content)content.scrollTop=0;
  }
  map.on('popupopen',event=>{
    selectedPopup=event.popup;
    cancelAnimationFrame(popupAnchorFrame);
    popupAnchorFrame=requestAnimationFrame(()=>positionSelectedPopup(event.popup));
  });

  map.attributionControl.setPrefix('Leaflet');
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
  tile.on('tileerror',()=>{status.textContent='지도 배경을 불러오지 못했습니다. 연결 상태를 확인해 주세요. 설치 목록은 아래에서 볼 수 있습니다.';});
  const officePoints = [];
  for (const office of offices) {
    const coordinate = [office.latitude,office.longitude]; officePoints.push(coordinate);
    const popup = document.createElement('div');
    const title = document.createElement('strong'); title.textContent = office.name; popup.append(title);
    const address = document.createElement('p'); address.textContent = office.address; popup.append(address);
    if (office.name === '영종소방서') { const info = document.createElement('p'); info.textContent='공항119안전센터와 같은 주소'; popup.append(info); }
    const icon = L.divIcon({className:'fire-marker',html:'<span>119</span>',iconSize:[38,42],iconAnchor:[19,42],popupAnchor:[0,-42]});
    const marker = L.marker(coordinate,{icon,title:office.name,alt:office.name,bubblingMouseEvents:false}).addTo(map).bindPopup(popup).bindTooltip(office.name,{direction:'top',offset:[0,-38]});
    const button=document.createElement('button');button.type='button';button.className='point-item';button.textContent='119 · '+office.name;
    const small=document.createElement('small');small.textContent=office.address;button.append(small);
    button.onclick=()=>{map.setView(coordinate,16);marker.openPopup();document.getElementById('installationMap').scrollIntoView({behavior:'smooth',block:'center'});};
    document.getElementById('officeList').append(button);
  }
  map.fitBounds(officePoints,{padding:[42,42],maxZoom:12});
  // Leaflet circles use geographic meters, independent of zoom level.
  const radii = [100,200,300,500];
  let radiusIndex = -1, measurementCenter = null, measurementCircle = null, measurementMarker = null;
  const rulerButton = document.getElementById('rulerButton');
  const measureHelp = document.getElementById('measureHelp');
  function renderMeasurement() {
    const radius = radii[radiusIndex];
    if (!measurementCenter) {
      measureHelp.textContent = `반경 ${radius}m · 지도에서 중심점을 선택하세요. 직선거리 기준입니다.`;
      return;
    }
    if (!measurementCircle) {
      measurementCircle = L.circle(measurementCenter,{radius,color:'#247cc2',weight:2,fillColor:'#3698ea',fillOpacity:0.22,interactive:false}).addTo(map);
      measurementMarker = L.circleMarker(measurementCenter,{radius:5,color:'#fff',weight:2,fillColor:'#176bb0',fillOpacity:1,interactive:false}).addTo(map);
    } else {
      measurementCircle.setLatLng(measurementCenter).setRadius(radius);
      measurementMarker.setLatLng(measurementCenter);
    }
    measureHelp.textContent = `선택한 중심에서 반경 ${radius}m (지름 ${radius*2}m) · 지도에서 다른 곳을 누르면 중심이 이동합니다. 등산로를 따라 이동한 거리와는 다릅니다.`;
  }
  rulerButton.addEventListener('click',()=>{
    radiusIndex = (radiusIndex+1)%radii.length;
    rulerButton.textContent = `📏 ${radii[radiusIndex]}m`;
    rulerButton.setAttribute('aria-pressed','true');
    document.getElementById('installationMap').style.cursor='crosshair';
    renderMeasurement();
  });
  map.on('click',event=>{
    if(radiusIndex<0)return;
    measurementCenter=event.latlng;
    renderMeasurement();
  });
  L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);

  // Show the visitor's position only after an explicit button press.
  let userLocationMarker=null, userLocationSelected=false;
  const myLocationButton=document.getElementById('myLocation');
  const myLocationStatus=document.getElementById('myLocationStatus');
  myLocationButton.addEventListener('click',()=>{
    if(!window.isSecureContext || !navigator.geolocation){
      myLocationStatus.textContent='현재 위치를 사용할 수 없습니다. HTTPS 주소를 Safari 또는 Chrome에서 열어 주세요.';return;
    }
    userLocationSelected=true;
    myLocationButton.disabled=true;myLocationButton.textContent='위치 확인 중…';
    myLocationStatus.textContent='현재 위치를 확인합니다. 브라우저의 위치 권한 요청을 허용해 주세요.';
    navigator.geolocation.getCurrentPosition(result=>{
      myLocationButton.disabled=false;myLocationButton.textContent='📍 내 현재 위치';
      const center=L.latLng(result.coords.latitude,result.coords.longitude);
      if(!userLocationMarker){
        const icon=L.divIcon({className:'my-location-marker',html:'<span class="my-location-dot"></span>',iconSize:[24,24],iconAnchor:[12,12]});
        userLocationMarker=L.marker(center,{icon,title:'내 현재 위치',alt:'내 현재 위치',zIndexOffset:1000,interactive:false,keyboard:false,bubblingMouseEvents:false}).addTo(map);
      }else userLocationMarker.setLatLng(center);
      map.fitBounds(center.toBounds(600),{padding:[24,24],maxZoom:18,animate:false});
      myLocationStatus.textContent='내 현재 위치를 중심으로 약 300m 주변을 표시했습니다. GPS 정확도 약 '+Math.round(result.coords.accuracy)+'m · 다시 누르면 위치를 갱신합니다.';
      document.getElementById('installationMap').scrollIntoView({behavior:'smooth',block:'center'});
    },error=>{
      myLocationButton.disabled=false;myLocationButton.textContent='📍 내 현재 위치';
      myLocationStatus.textContent=({1:'위치 권한이 거부되었습니다. 브라우저 설정에서 위치를 허용한 뒤 다시 눌러 주세요.',2:'현재 위치를 확인할 수 없습니다. 신호가 잘 잡히는 곳에서 다시 눌러 주세요.',3:'위치 확인 시간이 초과되었습니다. 다시 눌러 주세요.'})[error.code]||'현재 위치를 확인하지 못했습니다. 다시 눌러 주세요.';
    },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  });

  const issueMarkers=new Map();let issuePoints=new Set(),issueRefreshBusy=false;
  function paintIssueMarkers(){for(const [id,marker] of issueMarkers){const active=issuePoints.has(id),element=marker.getElement();if(element)element.classList.toggle('issue-alert-marker',active);const popup=marker.getPopup()?.getContent();if(popup&&typeof popup.querySelector==='function'){let warning=popup.querySelector('.issue-warning');if(active&&!warning){warning=document.createElement('p');warning.className='issue-warning';warning.textContent='⚠ 미해결 이상 신고가 있습니다.';popup.prepend(warning);}else if(!active&&warning)warning.remove();}}}
  async function refreshIssueMarkers(){if(issueRefreshBusy||!window.YJManagement)return;issueRefreshBusy=true;try{issuePoints=await window.YJManagement.openIssuePoints();paintIssueMarkers();}finally{issueRefreshBusy=false;}}
  function trackIssueMarker(id,marker){issueMarkers.set(id,marker);paintIssueMarkers();}
  window.addEventListener('yj-issues-changed',refreshIssueMarkers);
  window.addEventListener('storage',e=>{if(e.key==='yj.issues.changed')refreshIssueMarkers();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshIssueMarkers();});
  setInterval(()=>{if(!document.hidden)refreshIssueMarkers();},15000);
  refreshIssueMarkers();
  const points = [...officePoints];
  let count=0;
  document.getElementById('stationView').onclick=()=>map.setView(station,16);
  document.getElementById('allView').onclick=()=>points.length>1?map.fitBounds(points,{padding:[32,32],maxZoom:16}):map.setView(station,13);
  try {
    const response=await fetch('locations.json',{cache:'no-cache'});if(!response.ok)throw new Error('load');
    let data=await response.json();if(!Array.isArray(data))throw new Error('format');
    if(window.YJManagement?.local){try{const cached=await window.YJManagement.local.all('points');data=data.map(x=>{const merged={...x,...(cached.find(y=>y.id===x.id&&y._dirty)||{})};return x.coordinateSource==='photo-exif'?{...merged,latitude:x.latitude,longitude:x.longitude,coordinateSource:x.coordinateSource,photoLatitude:x.photoLatitude,photoLongitude:x.photoLongitude,signLatitude:x.signLatitude,signLongitude:x.signLongitude,comparisonDistanceM:x.comparisonDistanceM}:merged;});await window.YJManagement.local.merge('points',data.map(x=>({...x,_static:true,approved_at:x.approved_at||'2000-01-01T00:00:00Z',expires_at:'infinity'})));}catch{}}

    const sitePopupOptions=()=>({maxWidth:Math.min(290,window.innerWidth-64),maxHeight:Math.max(120,Math.min(Math.floor(window.innerHeight*.45),map.getSize().y-100)),autoPan:false,autoPanPaddingTopLeft:[12,20],autoPanPaddingBottomRight:[12,20]});
    const alternativeLayer=L.layerGroup().addTo(map);
    function comparison(point,marker,location,content){
      if(point.coordinateSource!=='photo-exif')return;
      const alternative=[point.signLatitude,point.signLongitude],gap=Number(point.comparisonDistanceM);
      const info=document.createElement('p');info.textContent='촬영 GPS 기본 위치 · 표지판과 약 '+gap+'m 차이';content.append(info);
      if(gap<=20||!alternative.every(Number.isFinite)){marker.on('popupopen',()=>alternativeLayer.clearLayers());return;}
      const warning=document.createElement('p');warning.textContent='좌표 차이가 커서 실제 위치가 다를 수 있습니다. 이곳에 소화기가 없으면 주황색 표지판 기록 위치도 확인해 주세요.';warning.style.cssText='padding:8px;background:#fff3df;color:#87420d;border-radius:6px;font-weight:bold';content.prepend(warning);
      const go=document.createElement('button');go.type='button';go.textContent='주황색 표지판 위치로 이동';content.append(go);
      const altContent=document.createElement('div'),title=document.createElement('strong');title.textContent='표지판 기록 대체 위치 · '+point.name;altContent.append(title);
      const desc=document.createElement('p');desc.textContent='표지판 기록 위치 · 촬영 GPS와 약 '+gap+'m 차이. 실제 설치 위치는 확인이 필요합니다.';altContent.append(desc);
      const link=document.createElement('a');link.textContent='표지판 위치를 Google 지도에서 보기 ↗';link.href='https://www.google.com/maps?q='+alternative.join(',');link.target='_blank';link.rel='noopener noreferrer';altContent.append(link);
      const back=document.createElement('button');back.type='button';back.textContent='촬영 GPS 기본 위치로 돌아가기';altContent.append(document.createElement('br'),back);
      let altMarker;
      const show=()=>{alternativeLayer.clearLayers();altMarker=L.circleMarker(alternative,{radius:10,color:'#fff',weight:3,fillColor:'#f28c18',fillOpacity:1}).addTo(alternativeLayer).bindPopup(altContent,sitePopupOptions());L.polyline([location,alternative],{color:'#f28c18',weight:2,dashArray:'6 7'}).addTo(alternativeLayer);map.fitBounds([location,alternative],{padding:[45,45],maxZoom:17,animate:false});marker.getPopup()?.update();};
      marker.on('popupopen',show);
      go.onclick=()=>{if(!altMarker)show();map.setView(alternative,18);altMarker.openPopup();};
      back.onclick=()=>{map.setView(location,18);marker.openPopup();};
    }

    let invalid=0;
    for(const point of data){
      if(!point || typeof point.latitude!=='number'||typeof point.longitude!=='number'||!Number.isFinite(point.latitude)||!Number.isFinite(point.longitude)||Math.abs(point.latitude)>90||Math.abs(point.longitude)>180){invalid++;continue;}
      const location=[point.latitude,point.longitude];points.push(location);count++;
      const content=document.createElement('div');const heading=document.createElement('strong');heading.textContent=point.name||`설치 지점 ${count}`;content.append(heading);
      for(const value of [point.type,point.installedAt,point.note]){if(value){const p=document.createElement('p');p.textContent=String(value);content.append(p);}}
      const coords=document.createElement('p');coords.textContent=`${point.latitude}, ${point.longitude}`;content.append(coords);
      const link=document.createElement('a');link.textContent='Google 지도에서 보기 ↗';link.href=`https://www.google.com/maps?q=${point.latitude},${point.longitude}`;link.target='_blank';link.rel='noopener noreferrer';content.append(link);
      if(point.photo){const url=new URL(String(point.photo),window.location.href);if(url.origin===window.location.origin){const img=document.createElement('img');img.src=url.href;img.alt=heading.textContent+' 설치 사진';img.loading='lazy';content.append(document.createElement('br'),img);}}
      if(window.YJManagement) window.YJManagement.decorate(content,point);
      const marker=L.circleMarker(location,{radius:8,color:'#fff',weight:2,fillColor:['photo-exif','plus-code'].includes(point.coordinateSource)?'#1976d2':'#d92536',fillOpacity:1}).addTo(map).bindPopup(content,sitePopupOptions());trackIssueMarker(point.id,marker);comparison(point,marker,location,content);
      const button=document.createElement('button');button.className='point-item';button.type='button';button.textContent=window.YJManagement.locationName(point);
      const small=document.createElement('small');small.textContent='설치 의용소방대: '+(point.volunteer_team||'미등록');button.append(small);
      button.onclick=()=>{map.setView(location,17);marker.openPopup();document.getElementById('installationMap').scrollIntoView({behavior:'smooth',block:'center'});};document.getElementById('pointList').append(button);
      if(!requestedPointShown && new URLSearchParams(window.location.search).get('point')===point.id){map.setView(location,17);marker.openPopup();requestedPointShown=true;}
    }
    document.getElementById('pointCount').textContent=String(count);document.getElementById('emptyPoints').hidden=count>0;
    status.textContent=`등록된 설치 지점 ${count}곳${invalid?' · 좌표 오류 '+invalid+'건 제외':''}`;
  }catch {status.textContent='설치 위치 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';document.getElementById('emptyPoints').textContent='설치 목록을 확인할 수 없습니다.';}
  const staticCount=count;
  const permanentPoints=[...points];
  const cfg=window.APP_CONFIG||{};
  if(/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.supabaseUrl||'') && cfg.supabaseAnonKey){
    try{
      let client;
      try{const {createClient}=await window.YJManagement.limited(import('https://esm.sh/@supabase/supabase-js@2'));client=createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);}catch{}
      let tempLayers=[],tempItems=[],firstLoad=true;const tempPhotoCache=new Map();
      const loadTemporary=async()=>{
        let result={error:{code:'offline'}};
        if(client)try{result=await window.YJManagement.limited(client.from('temporary_reports').select('id,latitude,longitude,accuracy_m,submitted_at,expires_at,approved_at,name,address,note,volunteer_team').gt('expires_at',new Date().toISOString()).order('submitted_at',{ascending:false}));}catch{}
        if(client && result.error && (result.error.code==='42703'||result.error.code==='PGRST204')){
          try{result=await window.YJManagement.limited(client.from('temporary_reports').select('id,latitude,longitude,accuracy_m,submitted_at,expires_at,approved_at').gt('expires_at',new Date().toISOString()).order('submitted_at',{ascending:false}));}catch{}
        }
        const offline=Boolean(result.error);
        try{const local=window.YJManagement.local;if(!result.error){const remoteRows=result.data||[];await local.merge('points',remoteRows.map(x=>({...x,_server_record:true,_server_approved_at:x.approved_at||null})));const cachedRows=await local.all('points'),serverById=new Map(remoteRows.map(x=>[String(x.id),x]));await local.put('points',cachedRows.map(x=>{const remote=serverById.get(String(x.id));return remote?{...x,_server_record:true,_server_approved_at:remote.approved_at||null}:x;}));}const cached=await local.all('points');result={data:cached.filter(x=>{const approved=x._server_record?x._server_approved_at:x.approved_at;return !x._static&&!x.rejected_at&&(approved||!x.expires_at||x.expires_at==='infinity'||Date.parse(x.expires_at)>Date.now());})};}catch{if(result.error)throw result.error;}
        for(const item of tempLayers)map.removeLayer(item);
        for(const item of tempItems)item.remove();
        tempLayers=[];tempItems=[];
        for(const point of result.data||[]){
          if(point._server_record)point.approved_at=point._server_approved_at||null;
          const cachedPhotos=tempPhotoCache.get(String(point.id));if(cachedPhotos)Object.assign(point,cachedPhotos);
          const location=[point.latitude,point.longitude];
          const popup=document.createElement('div');const title=document.createElement('strong');title.textContent=point.approved_at?'담당자 승인 · 영구 등록 지점':'최근 접수 위치 · 7일 임시 표시';popup.append(title);
          const date=document.createElement('p');date.textContent=(point.approved_at?'승인 '+new Date(point.approved_at).toLocaleString('ko-KR'):'접수 '+new Date(point.submitted_at).toLocaleString('ko-KR')+' · 7일 후 만료')+' · GPS 오차 약 '+point.accuracy_m+'m';popup.append(date);
          const link=document.createElement('a');link.href='https://www.google.com/maps?q='+point.latitude+','+point.longitude;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Google 지도에서 보기 ↗';popup.append(link);
          const M=window.YJManagement;let photoSlot=null;
          if(M){
            popup.replaceChildren();popup.className='extinguisher-popup temporary-point-popup';const head=document.createElement('div');head.className='temporary-popup-head';head.append(M.el('strong',M.locationName(point)));const badge=M.el('span',point.approved_at?'영구 등록':'승인 대기 · 7일 임시');badge.className='temporary-popup-badge '+(point.approved_at?'is-approved':'');head.append(badge);popup.append(head);const details=document.createElement('div');details.className='temporary-popup-details';details.append(M.el('p','설치 대대 '+(point.volunteer_team||'미선택')),M.el('p',(point.approved_at?'승인 ':'접수 ')+new Date(point.approved_at||point.submitted_at).toLocaleString('ko-KR')));popup.append(details);if(point.note){const note=M.el('p','상세 위치 · '+point.note);note.className='temporary-popup-note';popup.append(note);}photoSlot=M.el('div');photoSlot.className='installation-photo-content';if(point.photo_before_data||point.photo_after_data||point.photo_data||point.photo)M.installationPhotos(photoSlot,point);else photoSlot.append(M.el('p','사진을 불러오는 중…'));popup.append(photoSlot);link.className='temporary-popup-map-link';link.textContent='지도에서 위치 확인 ↗';popup.append(link);
          }
          let cancelEntries=[];
          try { cancelEntries=JSON.parse(localStorage.getItem('yjfireclimbing.cancelTokens.v1')||'[]'); } catch {}
          const cancelEntry=cancelEntries.find(entry=>entry.id===point.id && entry.expiresAt>Date.now());
          if(!point.approved_at && (cancelEntry||point._owned)){const edit=document.createElement('button');edit.type='button';edit.className='button secondary full';edit.textContent='설치 전·후 사진 수정';edit.onclick=()=>window.YJManagement.editTemporaryPhotos(point,cancelEntry?.token,loadTemporary);popup.append(edit);}
          if(client && cancelEntry && !point.approved_at){
            const cancelButton=document.createElement('button');cancelButton.type='button';cancelButton.className='point-cancel';cancelButton.textContent='이 요청 취소 · 지도에서 삭제';
            cancelButton.style.cssText='display:block;margin-top:10px;padding:8px 12px;border:1px solid #b83232;border-radius:8px;background:#fff5f5;color:#a22222;font:inherit;font-weight:700;cursor:pointer';
            cancelButton.addEventListener('click',async()=>{
              if(!window.confirm('이 기기에서 보낸 임시 위치 요청을 취소하고 지도에서 삭제할까요?'))return;
              cancelButton.disabled=true;cancelButton.textContent='요청을 취소하고 있습니다…';
              let cancelled;
              try { cancelled=await client.rpc('cancel_temporary_report',{p_id:point.id,p_token:cancelEntry.token}); }
              catch(error) { cancelled={error}; }
              if(cancelled.error||cancelled.data!==true){cancelButton.disabled=false;cancelButton.textContent='취소 기능 설정을 확인해 주세요';console.error('temporary report cancellation failed',cancelled.error);return;}
              try { localStorage.setItem('yjfireclimbing.cancelTokens.v1',JSON.stringify(cancelEntries.filter(entry=>entry.id!==point.id))); } catch {}
              try{await window.YJManagement.local.put('points',[{...point,rejected_at:new Date().toISOString(),_dirty:true}]);}catch{}
              await loadTemporary();
              status.textContent='임시 위치 요청을 취소했습니다.';
            });
            popup.append(cancelButton);
          }
          if(point.approved_at && M){const decorated=M.decorate(popup,point);photoSlot=decorated.photoSlot;}
          const marker=L.circleMarker(location,{radius:point.approved_at?10:9,color:'#fff',weight:3,fillColor:point.approved_at?'#d92536':'#1683c4',fillOpacity:1}).addTo(map).bindPopup(popup,{maxWidth:290,maxHeight:Math.round(window.innerHeight*.55)});
          marker.on('popupopen',async()=>{if(!M||!client||!point._server_record||point._photosLoaded||point._photosLoading)return;const existing=point.photo_before_data||point.photo_after_data||point.photo_data||point.photo;if(existing){point._photosLoaded=true;return;}point._photosLoading=true;if(photoSlot)photoSlot.replaceChildren(M.el('p','사진을 불러오는 중…'));try{const r=await M.limited(client.from('temporary_reports').select('photo_data,photo_before_data,photo_after_data').eq('id',point.id).maybeSingle());if(r.error)throw r.error;const photoData=r.data||{};Object.assign(point,photoData);tempPhotoCache.set(String(point.id),photoData);point._photosLoaded=true;if(photoSlot){photoSlot.replaceChildren();if(photoData.photo_before_data||photoData.photo_after_data||photoData.photo_data)M.installationPhotos(photoSlot,point);else photoSlot.append(M.el('p','등록된 사진이 없습니다.'));}await M.local.merge('points',[{id:point.id,...photoData}]);}catch(error){point._photosLoaded=false;if(photoSlot)photoSlot.replaceChildren(M.el('p','사진을 불러오지 못했습니다. 팝업을 닫고 다시 열어 주세요.'));console.warn('temporary report photos could not be loaded',error);}finally{point._photosLoading=false;}});trackIssueMarker(point.id,marker);tempLayers.push(marker);
          const button=document.createElement('button');button.className='point-item';button.type='button';button.textContent=window.YJManagement.locationName(point);const small=document.createElement('small');small.textContent='설치 의용소방대: '+(point.volunteer_team||'미등록')+(point.approved_at?'':' · 신청 중');button.append(small);button.onclick=()=>{map.setView(location,17);marker.openPopup();document.getElementById('installationMap').scrollIntoView({behavior:'smooth',block:'center'});};document.getElementById('pointList').append(button);tempItems.push(button);if(!requestedPointShown && new URLSearchParams(locationSearch()).get('point')===point.id){map.setView(location,17);marker.openPopup();requestedPointShown=true;}
        }
        const livePoints=(result.data||[]).map(point=>[point.latitude,point.longitude]);points.splice(0,points.length,...permanentPoints,...livePoints);
        const permanentCount=staticCount+(result.data||[]).filter(point=>point.approved_at).length;
        const temporaryCount=(result.data||[]).filter(point=>!point.approved_at).length;
        const total=staticCount+(result.data||[]).length;document.getElementById('pointCount').textContent=String(total);document.getElementById('emptyPoints').hidden=total>0;
        if(firstLoad&&livePoints.length&&!requestedPointShown&&!userLocationSelected){map.fitBounds(points,{padding:[32,32],maxZoom:15});firstLoad=false;}
        status.textContent='최근 접수 '+temporaryCount+'곳 · 영구 등록 '+permanentCount+'곳'+(offline?' · 이 기기에 저장된 자료':'');
      };
      await loadTemporary();
      if(client)client.channel('temporary-map-locations').on('postgres_changes',{event:'*',schema:'public',table:'temporary_reports'},()=>loadTemporary()).subscribe();
      window.setInterval(()=>loadTemporary().catch(error=>{status.textContent='최근 접수 위치를 새로고침하지 못했습니다.';console.error(error);}),60000);
    }catch(error){status.textContent='Supabase 임시 위치를 불러오지 못했습니다. GPS 접수는 계속 이메일로 받을 수 있습니다.';console.error('temporary location map failed',error);}
  } else {status.textContent='Supabase 연결 후 최근 접수 위치가 7일간 표시됩니다.';}
})();

