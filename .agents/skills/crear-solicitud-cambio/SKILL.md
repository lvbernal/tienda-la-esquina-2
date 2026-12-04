---
name: crear-solicitud-cambio
description: "Ayuda a definir una solicitud de cambio y publicarla como GitHub issue en lvbernal/tienda-la-esquina-2 usando la plantilla del proyecto. Usar para crear o redactar un issue; no para implementar uno existente."
---

# Crear una solicitud de cambio

Repositorio de destino: `lvbernal/tienda-la-esquina-2`. Responde en español, salvo que el usuario pida otro idioma. La creación de estos archivos de gobernanza no autoriza a publicar issues: aplica este flujo cuando el usuario solicite una nueva solicitud de cambio.

## Definir el cambio

1. Ubica la raíz del repositorio con `git rev-parse --show-toplevel`. Lee la [plantilla de solicitud de cambio](../../../.github/ISSUE_TEMPLATE/solicitud-cambio.md) y el contexto del proyecto que sea relevante para la petición (`CONTEXTO.md`, `README.md` y los archivos afectados).
2. Extrae lo que el usuario ya haya definido. Pregunta solo por datos que impidan describir el problema, el resultado deseado o sus criterios de aceptación. Agrupa las dudas importantes en una intervención breve y ofrece una redacción concreta para ayudarle a decidir. Continúa investigando el proyecto mientras esperas respuestas que no bloqueen esa investigación.
3. Redacta un título `SC: <acción y resultado concreto>`. Completa todas las secciones de la plantilla con información específica, elimina los comentarios guía y no publiques opciones sin resolver. Si falta la prioridad, propone **media** e identifica esa suposición. Los criterios deben ser observables y verificables; no inventes requisitos, compromisos de entrega ni decisiones del usuario. En referencias opcionales puedes usar «No aplica».
4. Busca issues relacionados en este repositorio antes de crear uno. Compara el alcance y el resultado esperado, no solo el título. Si ya existe la misma solicitud, devuelve su enlace y ofrece trabajar sobre ella; no la dupliques ni modifiques el issue existente sin que el usuario lo pida.

## Publicar

Usa preferentemente el conector GitHub: descubre las herramientas disponibles para buscar y crear issues y envía `repository_full_name: "lvbernal/tienda-la-esquina-2"`, el título y el cuerpo Markdown mediante argumentos estructurados. El cuerpo contiene solo las secciones de la plantilla, sin su frontmatter YAML.

Si el conector no está disponible o no tiene acceso, usa `gh` autenticado para este repositorio. Comprueba `gh auth status` y busca solicitudes con `gh issue list --repo lvbernal/tienda-la-esquina-2 --state all --search <términos>`. Guarda el cuerpo exacto en un archivo temporal y ejecuta:

```bash
gh issue create --repo lvbernal/tienda-la-esquina-2 --title "$titulo" --body-file "$archivo_issue"
```

Pasa el título como un argumento literal y usa un archivo para el cuerpo; no interpoles el texto del usuario como código de shell. No asignes etiquetas, responsables ni milestones salvo que el usuario lo solicite y existan en el repositorio.

Muestra el título y el contenido terminado antes de la publicación. Si el usuario ya solicitó crear/publicar el issue o ejecutar el flujo completo, procede con esa autorización sin otra confirmación. Si pidió solamente un borrador, entrégalo sin publicar. Si no está claro si quiere publicarlo, conserva el borrador y pregunta por esa acción concreta.

Ante un timeout o una respuesta ambigua al crear, comprueba si el issue apareció en GitHub antes de reintentar, también si vas a cambiar del conector a `gh`. Si no puedes determinarlo, entrega el borrador e informa de la incertidumbre; no arriesgues crear duplicados. Si no hay acceso mediante ninguna herramienta, deja título y cuerpo listos e indica qué autenticación falta.

Al terminar, devuelve el número y la URL real del issue y una frase con su objetivo. No afirmes que se publicó sin una respuesta o lectura que lo confirme.
