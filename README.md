# Nuestra galería

Galería de arte 3D para parejas, pensada para el teléfono: un pasillo de museo que se recorre en primera persona con sus propias fotografías.

## Instalar

1. Abre la dirección de GitHub Pages de este repositorio en el teléfono.
2. **Android (Chrome):** toca «Instalar en este teléfono» en la portada, o menú ⋮ → Instalar app.
3. **iPhone (Safari):** Compartir → Agregar a inicio.

## Publicar

En GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

## Galería compartida

Con Firebase configurado, la app pide un código al abrirse en un dispositivo nuevo. Quien tenga el código ve y cambia la misma sala, fotos y música.

1. Crea un proyecto en <https://console.firebase.google.com> (plan gratuito Spark) y agrega una app web.
2. Crea una base de datos **Firestore** en modo de producción.
3. En **Firestore → Reglas**, pega el contenido de `firestore.rules` y publica.
4. Pon los datos de la app web en `firebase-config.js`: `export default { apiKey: '…', projectId: '…', appId: '…' };`

Mientras `firebase-config.js` valga `null`, todo se guarda solo en el dispositivo.

## Privacidad

Con la galería compartida, fotos, nombres, canciones y ajustes se cifran en el teléfono (AES-GCM, clave derivada del código con PBKDF2) antes de enviarse. El código no se envía ni se puede recuperar. Quien lo tenga puede verlo y cambiarlo todo, así que conviene que sea largo y difícil de adivinar.

## Créditos

- Motor 3D: [three.js](https://threejs.org) r170, licencia MIT (`vendor/three/LICENSE`).
- Cielos: [Poly Haven](https://polyhaven.com/hdris), CC0, color ajustado.
- Paredes, pisos, maderas y césped: [ambientCG](https://ambientcg.com) y [Poly Haven](https://polyhaven.com/textures), CC0.
- Lámparas y marcos tallados: modelos de [Poly Haven](https://polyhaven.com), CC0, simplificados.
- Sonidos, recortados y ajustados: lluvia de [alex36917](https://freesound.org/people/alex36917/sounds/524605/) (CC BY); viento de [felix.blume](https://freesound.org/people/felix.blume/sounds/217506/) (CC0); aves de [kvgarlic](https://freesound.org/people/kvgarlic/sounds/156826/) (CC0); grillos de [Lisa Redfern](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) (dominio público).
- Sincronización: Firebase JS SDK 11, licencia Apache 2.0 (`vendor/firebase/LICENSE`).
- Tipografías: Google Fonts.
