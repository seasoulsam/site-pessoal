document.addEventListener("DOMContentLoaded", () => {
    const origem = document.getElementById("nota-obsidian");
    const destino = document.getElementById("conteudo-ensaio");
    if (!origem || !destino) return;

    function formatarInline(texto) {
        return texto
            .replace(/\\([.#\-_*()])/g, "$1")
            .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/(^|[\s(>"])_([^_]+)_(?=[\s.,;:!?<)"']|$)/g, "$1<em>$2</em>")
            .replace(/(^|[\s(>"])\*([^*]+)\*(?=[\s.,;:!?<)"']|$)/g, "$1<em>$2</em>");
    }

    const linhas = origem.textContent.replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let i = 0;

    while (i < linhas.length) {
        const linha = linhas[i];
        const limpa = linha.trim();

        if (!limpa) {
            i++;
            continue;
        }

        // Bloco HTML direto (ex: <video>...</video>)
        if (/^<(video|figure|iframe|div)\b/i.test(limpa)) {
            const tag = limpa.match(/^<([a-z0-9]+)/i)[1].toLowerCase();
            const blocoHtml = [linha];
            while (i + 1 < linhas.length && !new RegExp(`</${tag}>`, "i").test(linhas[i])) {
                i++;
                blocoHtml.push(linhas[i]);
            }
            html.push(blocoHtml.join("\n"));
            i++;
            continue;
        }

        // Linha divisória (___ ou ---)
        if (/^([-_*])\1{2,}$/.test(limpa)) {
            html.push("<hr>");
            i++;
            continue;
        }

        // Títulos ## e ###
        const matchTitulo = limpa.match(/^(#{2,3})\s+(.+)$/);
        if (matchTitulo) {
            const nivel = matchTitulo[1].length;
            html.push(`<h${nivel}>${formatarInline(matchTitulo[2])}</h${nivel}>`);
            i++;
            continue;
        }

        // Imagem sozinha na linha
        const matchImg = limpa.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (matchImg) {
            html.push(`<figure><img src="${matchImg[2]}" alt="${matchImg[1]}" loading="lazy"></figure>`);
            i++;
            continue;
        }

        // Citações (>)
        if (/^>\s?/.test(limpa)) {
            const paragrafosQuote = [];
            let atual = [];
            while (i < linhas.length && /^>\s?/.test(linhas[i].trim())) {
                const conteudoQuote = linhas[i].trim().replace(/^>\s?/, "");
                if (conteudoQuote === "") {
                    if (atual.length) {
                        paragrafosQuote.push(`<p>${formatarInline(atual.join(" "))}</p>`);
                        atual = [];
                    }
                } else {
                    atual.push(conteudoQuote);
                }
                i++;
            }
            if (atual.length) {
                paragrafosQuote.push(`<p>${formatarInline(atual.join(" "))}</p>`);
            }
            html.push(`<blockquote>${paragrafosQuote.join("")}</blockquote>`);
            continue;
        }

        // Listas (- item, incluindo subitens recuados)
        if (/^\s*-\s+/.test(linha)) {
            const itens = [];
            while (i < linhas.length && /^\s*-\s+/.test(linhas[i])) {
                const recuo = linhas[i].match(/^(\s*)/)[1].length;
                const textoItem = formatarInline(linhas[i].replace(/^\s*-\s+/, ""));
                if (recuo >= 2 && itens.length > 0) {
                    itens[itens.length - 1].sub.push(textoItem);
                } else {
                    itens.push({ texto: textoItem, sub: [] });
                }
                i++;
            }
            const listaHtml = itens.map(item => {
                const subHtml = item.sub.length
                    ? `<ul>${item.sub.map(s => `<li>${s}</li>`).join("")}</ul>`
                    : "";
                return `<li>${item.texto}${subHtml}</li>`;
            }).join("");
            html.push(`<ul>${listaHtml}</ul>`);
            continue;
        }

        // Parágrafo comum (respeita quebra manual com dois espaços no fim)
        const linhasParagrafo = [];
        while (
            i < linhas.length &&
            linhas[i].trim() !== "" &&
            !/^(#{2,3}\s|>\s?|([-_*])\1{2,}$|\s*-\s+|!\[[^\]]*\]\([^)]+\)$|<(video|figure|iframe|div)\b)/i.test(linhas[i].trim())
        ) {
            const temBr = /\s{2,}$/.test(linhas[i]);
            linhasParagrafo.push(formatarInline(linhas[i].trim()) + (temBr ? "<br>" : ""));
            i++;
        }
        html.push(`<p>${linhasParagrafo.join(" ")}</p>`);
    }

    destino.innerHTML = html.join("\n");
});