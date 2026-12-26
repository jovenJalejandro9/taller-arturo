(function(){const s=document.createElement("link").relList;if(s&&s.supports&&s.supports("modulepreload"))return;for(const e of document.querySelectorAll('link[rel="modulepreload"]'))n(e);new MutationObserver(e=>{for(const r of e)if(r.type==="childList")for(const t of r.addedNodes)t.tagName==="LINK"&&t.rel==="modulepreload"&&n(t)}).observe(document,{childList:!0,subtree:!0});function a(e){const r={};return e.integrity&&(r.integrity=e.integrity),e.referrerPolicy&&(r.referrerPolicy=e.referrerPolicy),e.crossOrigin==="use-credentials"?r.credentials="include":e.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(e){if(e.ep)return;e.ep=!0;const r=a(e);fetch(e.href,r)}})();const c=[{slug:"dino-bola-3d",title:"Dino Bola Tragona 3D",engine:"3d",emoji:"🦕",description:"Rueda con un dedo por mundos jurásicos, pega huevos y palmeras y hazte gigante sin prisas.",status:"Jugable",accent:"#22c55e"},{slug:"dino-rebotes",title:"Dino Rebotes Mágicos",engine:"2d",emoji:"🥚",description:"Dispara huevos-estrella con notas musicales, poderes arcoíris y lluvia de confeti.",status:"Jugable",accent:"#f59e0b"},{slug:"dino-heroe",title:"Súper Dino vs. Oleadas",engine:"2d",emoji:"🦖",description:"Mueve a Súper Rex con un dedo, recoge gemas brillantes, elige poderes y vence al Mega-Spino.",status:"Jugable",accent:"#38bdf8"}],d=c,i=document.querySelector("#app");if(i){i.innerHTML=`
    <main class="hub">
      <header class="hub-header">
        <div class="hub-banner-wrap">
          <img class="hub-banner" src="./banner-jurasico.jpg" alt="Dinosaurios del Arcade de Arturo" />
        </div>
        <span class="hub-badge">🦖 AVENTURA JURÁSICA</span>
        <h1>Arcade de Arturo</h1>
        <p>Toca el dinosaurio que quieras para empezar a jugar.</p>
      </header>
      <section class="hub-grid" id="games-grid"></section>
    </main>
  `;const o=document.querySelector("#games-grid");for(const s of d){const a=document.createElement("a");a.className="game-card",a.href=`./games/${s.slug}/index.html`,a.style.setProperty("--accent",s.accent??(s.engine==="3d"?"#22c55e":"#38bdf8")),a.innerHTML=`
      <div class="game-card-top">
        <span class="game-emoji" aria-hidden="true">${s.emoji??"🎮"}</span>
        <span class="chip">${s.engine.toUpperCase()}</span>
      </div>
      <h2>${s.title}</h2>
      <p>${s.description}</p>
      <span class="play-cta">¡Jugar ahora! →</span>
    `,o.appendChild(a)}}
