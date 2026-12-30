# Specials Image Studio v2.0 — Creative Resizer & DDC Cox Publisher

Aplicación web **100% client-side** (HTML5 Canvas + JSZip + SheetJS) totalmente independiente de la herramienta de QA y Composer Builder, diseñada en **2 pasos** para:
1. **Adaptar creativos automotrices por grupos** a los *aspect ratios* exactos de Specials sin servidor y sin alterar los colores ni píxeles originales del creativo.
2. **Automatizar la subida a Media Library y la creación de Specials en DDC Cox (`apps.dealercenter.coxautoinc.com`)** mediante una extensión puente ligera de Chrome (*Manifest V3*), sin Selenium ni movimiento de mouse.

---

## 🎨 Paso 1: Imágenes & Aspect Ratios
- **Auto-Agrupación Inteligente**:
  - Agrupa lotes de creativos automáticamente por **Tipo de Creativo** (`Coupons / SL_M`, `Slides SL`, `SRP`, `Banners BN`) o por **Tamaño Original Exacto** (ej. todas las `650×400` en un grupo y todas las `1845×400` en otro).
  - Permite aplicar modos distintos a cada grupo simultáneamente (ej. **Estirar (`Stretch`)** los Coupons y **Contain + Blur** los Slides), además de overrides individuales por imagen (`✂️ Ajustar / Crop`).
- **3 Modos de Adaptación**:
  1. **Contain + Fill (Sin recorte)**: Centra el 100% de la imagen con **Blur Mirror / Zoom Fill**, **Negro (`#000000`)**, **Blanco (`#FFFFFF`)** o **Color Hex + Auto Borde**.
  2. **Estirar (`Stretch`)**: Ajusta directamente al ancho y alto objetivo.
  3. **Crop / Cover (`Recortar`)**: Editor visual interactivo con 8 tiradores y zoom.
- **Exportación Plana (Sin Subcarpetas)**:
  - Descarga individual, **Descargar Todo (.ZIP)** con el tamaño propio de cada grupo, o **Exportar en Varios Aspect Ratios (.ZIP)** eligiendo con checkboxes solo los *aspect ratios* que necesites.

---

## 🚀 Paso 2: Campaigns & Publicador DDC Cox
- **Lector de Briefs Excel (`.xlsx`)**:
  - Lee automáticamente las hojas `CampaignContent_1_10` y `CampaignContent_11_20` (`Content/Rework Assets`, `Headline → Title`, `Offer → Description`, `Body → Details`, `CTA`, `Disclaimer`, `Links`), ignorando columnas vacías u `OT` sin promoción.
- **Clustering en 2 Etapas + Fuzzy Matching Tolerante a Errores**:
  - Empareja imágenes con cada campaña por modelo (`Accord`, `CRV` → `CR-V`, `Sierra-1500`), por número (`#1_2000x500` → `Content 1`) o incluso con errores ortográficos compartidos (`solveado` → `Silverado`).
- **Extracción Inteligente de Vehículo y End Date**:
  - Detecta `Condition`, `Year` (opcional), `Make` (`Chevy` → `Chevrolet`) y `Model` aplicando reglas de dominio (`Sierra HD` → `Sierra 2500 HD`, `Silverado HD` → `Silverado 2500 HD`) y consulta el catálogo real del dealer en DDC.
  - Extrae el **End Date** del Disclaimer (ej. `by 1/4/27` → `2027-01-04`), permite aplicar un End Date global a todos los campaigns o inspeccionar la letra pequeña de la imagen con **🔍 Lupa**.
- **Explorador de Carpetas de Media Library**:
  - Navega y busca cualquier carpeta real del dealer (`Dropbox > D-123456`, `Managed Services > Site Services > ...`, `Managed Services > Postings > ...`), crea subcarpetas opcionales o **importa imágenes ya subidas en Media Library** directamente al Studio sin volver a subirlas.
- **Publicación 1-Click / Batch**:
  - Sube los creativos procesados por S3 Presigned URL (`presignedUrlV2` → `S3 PUT` → `write/uploads`) y publica cada promoción directamente en `promotions-manager/api/v2/promotions` activando únicamente los placements que tengan imagen asignada.

---

## 🧩 Cómo Instalar la Extensión Puente (`DDC Bridge Extension`)

Solo necesitas instalarla **una vez** en tu navegador Chrome / Edge:

1. Haz clic en **🧩 Extensión Bridge (.ZIP)** dentro de la pestaña **2. Campaigns & Publicador DDC** (o usa directamente la carpeta local `specials_studio/ddc_bridge_extension`).
2. Abre `chrome://extensions` en Chrome.
3. Activa **Modo de desarrollador** (*Developer mode*) arriba a la derecha.
4. Haz clic en **Cargar descomprimida** (*Load unpacked*) y selecciona la carpeta `ddc_bridge_extension`.
5. Abre o mantén abierta tu sesión en `https://apps.dealercenter.coxautoinc.com` en cualquier pestaña del mismo navegador: **Specials Studio** detectará automáticamente tu `siteId`, `userId` y `operator` (`JWTAuth`).
