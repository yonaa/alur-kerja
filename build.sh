#!/bin/sh
# Builds the single-file demo/index.html from src
cd "$(dirname "$0")" && mkdir -p demo && { cat src/head.html src/base.css src/flow.css src/ribbon.css src/fonts.css src/density.css; printf '</style>\n</head>\n<body>\n<header id="top"></header>\n<main id="view"></main>\n<dialog id="dlg"></dialog>\n<div id="toast" role="status" hidden></div>\n<script>\n'; cat src/packs.js src/engine.js src/density.js src/ribbon.js src/app.js; printf '\n</script>\n</body>\n</html>\n'; } > demo/index.html && wc -c demo/index.html
