'use strict';

const $ = id => document.getElementById(id);
const tabela = $('tabela-produtos');
const corpo = tabela.tBodies[0];
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarMoeda = valor => moeda.format(valor);
const exibir = valor => valor === null ? '—' : numero.format(valor);
const normalizar = texto => texto.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const dataArquivo = () => new Date().toLocaleDateString('sv-SE');
const icones = {
    search: 'M19 19l-4-4 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    filter: 'M3 4h18l-7 9v6l-4 2v-8z',
    plus: 'M12 5v14M5 12h14',
    folder: 'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z',
    save: 'M4 3h12l5 5v12H3V3h1 M8 3v6h8V3M7 20v-7h10v7',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    swap: 'M3 7h17l-4-4M21 17H4l4 4',
    file: 'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h6',
    files: 'M8 3h9l4 4v10H8z M16 3v5h5M3 7v14h13',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    close: 'M5 5l14 14M19 5 5 19'
};

function inserirIcone(elemento, nome) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="${icones[nome]}"/>`;
    elemento.prepend(svg);
}

let timer;
function avisar(texto) {
    clearTimeout(timer);
    $('aviso').textContent = texto;
    timer = setTimeout(() => $('aviso').textContent = '', 4300);
}

function ler(chave, padrao) {
    const dados = localStorage.getItem(chave);
    return dados ? JSON.parse(dados) : padrao;
}

function gravar(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
        return true;
    } catch {
        $('local').textContent = 'Erro ao salvar';
        avisar('Não foi possível salvar no navegador. Confira o espaço disponível.');
        return false;
    }
}

function restaurar(chave, padrao) {
    try { return ler(chave, padrao); }
    catch {
        avisar('Não foi possível recuperar os dados deste navegador.');
        return padrao;
    }
}

const catalogo = restaurar('gp_produtos', null);
const produtos = Array.isArray(catalogo) && catalogo.length ? catalogo : window.produtosIniciais;
let quantidades = restaurar('gp_quantidades', {}) || {};
const linhas = new Map();
let apenasLancados = false;
let arquivos = [];

function renderizarCabecalho() {
    const lojas = Pedido.lojas.map((loja, i) => {
        const classe = i < 2 ? 'transferencia' : '';
        return {
            titulo: `<th data-coluna="${loja}" colspan="2" scope="colgroup" class="loja ${classe}">${loja}</th>`,
            campos: `<th data-coluna="${loja}" scope="col" class="cx ${classe}">Cx</th><th data-coluna="${loja}" scope="col" class="${classe}">Un</th>`
        };
    });
    tabela.tHead.innerHTML = `<tr>
        <th class="col-descricao" rowspan="2" scope="col">Produto</th>
        <th class="col-codigo" rowspan="2" scope="col">Código</th>
        <th class="col-grupo" rowspan="2" scope="col">Grupo</th>
        <th class="col-fator" rowspan="2" scope="col">Un/Cx</th>
        <th class="col-custo" rowspan="2" scope="col">Custo cx</th>
        <th class="col-unitario" rowspan="2" scope="col">Custo un.</th>
        ${lojas.map(l => l.titulo).join('')}
        <th class="total" rowspan="2" scope="col">Total unid.</th>
        <th class="total" rowspan="2" scope="col" title="Inclui as unidades avulsas convertidas em caixas">Total cx</th>
        </tr><tr>${lojas.map(l => l.campos).join('')}</tr>`;
}

function celula(linha, classe, valor) {
    const td = linha.insertCell();
    td.className = classe;
    td.textContent = valor;
    td.title = valor;
    return td;
}

function campo(produto, td, classe, descricao, valor, passo) {
    const input = document.createElement('input');
    input.className = classe;
    input.type = 'number';
    input.inputMode = passo === 1 ? 'numeric' : 'decimal';
    input.min = 0;
    input.step = passo;
    input.value = valor;
    input.setAttribute('aria-label', produto.nome + ' · ' + descricao);
    td.append(input);
    return input;
}

function montarTabela() {
    const fragmento = document.createDocumentFragment();
    linhas.clear();
    produtos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    for (const p of produtos) {
        const tr = document.createElement('tr');
        tr.id = 'produto-' + p.codigo;
        tr.dataset.codigo = p.codigo;
        const nome = document.createElement('th');
        nome.scope = 'row';
        nome.className = 'col-descricao';
        nome.textContent = nome.title = p.nome;
        const codigo = document.createElement('small');
        codigo.textContent = p.codigo;
        nome.append(codigo);
        tr.append(nome);
        celula(tr, 'col-codigo', p.codigo);
        celula(tr, 'col-grupo', p.grupo);
        const fator = campo(p, celula(tr, 'col-fator', ''), 'input-edit fator', 'Unidades por caixa', p.fator, 'any');
        fator.id = 'fator-' + p.codigo;
        const custo = campo(p, celula(tr, 'col-custo', ''), 'input-edit custo', 'Custo da caixa', p.custoCaixa.toFixed(2), 0.01);
        custo.id = 'custo-caixa-' + p.codigo;
        const unitario = celula(tr, 'unitario col-unitario', formatarMoeda(p.custoUnidade));
        Pedido.lojas.forEach((loja, indice) => {
            for (const tipo of ['cx', 'un']) {
                const chave = `${p.codigo}::${loja}::${tipo}`;
                const td = tr.insertCell();
                td.dataset.coluna = loja;
                td.className = tipo + (indice < 2 ? ' transferencia' : '');
                const caixas = tipo === 'cx';
                const input = campo(p, td, 'input-' + tipo, loja + (caixas ? ' caixas' : ' unidades'),
                    quantidades[chave] ?? '', caixas ? 0.01 : 1);
                input.dataset.chave = chave;
                input.dataset.loja = loja;
                input.classList.toggle('preenchido', Number(input.value) > 0);
            }
        });
        const un = celula(tr, 'total total-geral', '');
        const cx = celula(tr, 'total total-caixas', '');
        un.id = 'total-' + p.codigo;
        cx.id = 'total-cx-' + p.codigo;
        const linha = { tr, p, fator, custo, unitario, un, cx, busca: normalizar(p.nome + ' ' + p.codigo) };
        linhas.set(String(p.codigo), linha);
        atualizarLinha(linha);
        fragmento.append(tr);
    }
    corpo.replaceChildren(fragmento);
    selecionarLoja();
    atualizarResumo();
    filtrar();
}

function atualizarLinha(linha) {
    const { tr, p, un, cx } = linha;
    const total = Pedido.calcular(p, quantidades);
    linha.total = total;
    tr.classList.toggle('lancado', total.ativo);
    tr.classList.toggle('pendente', total.pendente || total.caixas === null);
    un.textContent = exibir(total.unidades);
    cx.textContent = exibir(total.caixas);
    const motivo = 'Informe Un/Cx para calcular o total';
    un.title = total.pendente ? motivo : un.textContent + ' unidades';
    cx.title = total.caixas === null ? motivo : cx.textContent + ' caixas, incluindo avulsas';
}

function atualizarResumo() {
    const r = Pedido.resumo(Array.from(linhas.values(), l => l.total));
    $('n-produtos').innerHTML = `<b>${r.totalProdutos}</b> ${r.totalProdutos === 1 ? 'produto' : 'produtos'}`;
    $('n-un').innerHTML = `<b>${exibir(r.totalUnidades)}</b> unid.`;
    $('n-cx').innerHTML = `<b>${exibir(r.totalCaixas)}</b> cx`;
    const pendente = r.totalUnidades === null || r.totalCaixas === null;
    const ajuda = 'Falta Un/Cx. Informe quantas unidades vêm na caixa para calcular o total.';
    if (pendente && !$('loja').classList.contains('pendente')) {
        avisar(compacto.matches ? 'Selecione “Custos e Un/Cx” e informe as unidades por caixa.' : ajuda);
    }
    $('loja').classList.toggle('pendente', pendente);
    $('n-cx').title = pendente ? ajuda : 'Caixas de todas as lojas, incluindo unidades avulsas';
    const transferencias = Object.keys(quantidades).some(k => /::FCL[13]::/.test(k) && Number(quantidades[k]) > 0);
    $('btn-toggle-transferencia').classList.toggle('com-dados', transferencias);
}

function filtrar() {
    const termo = normalizar($('campo-busca').value);
    let encontrados = 0;
    for (const { tr, busca, total } of linhas.values()) {
        const visivel = busca.includes(termo) && (!apenasLancados || total.ativo);
        tr.hidden = !visivel;
        if (visivel) encontrados++;
    }
    $('sem-resultados').hidden = encontrados > 0;
    $('sem-resultados').textContent = termo ? 'Nenhum produto encontrado para esta busca.' : 'Nenhuma quantidade lançada.';
    tabela.parentElement.scrollTop = 0;
}

function editar(evento) {
    const input = evento.target;
    const linha = linhas.get(input.closest('tr').dataset.codigo);
    const { p, fator, custo, unitario } = linha;
    if (input.dataset.chave) {
        input.classList.toggle('preenchido', input.validity.valid && input.valueAsNumber > 0);
        if (!input.validity.valid) return;
        if (input.valueAsNumber > 0) quantidades[input.dataset.chave] = input.value;
        else delete quantidades[input.dataset.chave];
        // Um único estado, atualizado antes de mudar de célula ou recarregar.
        gravar('gp_quantidades', quantidades);
    } else {
        if (!fator.validity.valid || !custo.validity.valid) return;
        p.fator = Number(fator.value);
        p.custoCaixa = Number(custo.value);
        p.custoUnidade = p.fator ? p.custoCaixa / p.fator : 0;
        unitario.textContent = unitario.title = formatarMoeda(p.custoUnidade);
        gravar('gp_produtos', produtos);
        gravar('gp_ultimos_valores', { fator: p.fator, custoCaixa: p.custoCaixa });
    }
    atualizarLinha(linha);
    atualizarResumo();
}

const compacto = matchMedia('(max-width: 740px)');

function selecionarLoja() {
    const valor = $('loja').value;
    tabela.classList.toggle('custos', valor === 'custos');
    tabela.querySelectorAll('[data-coluna]').forEach(el => {
        el.hidden = compacto.matches && el.dataset.coluna !== valor;
    });
    tabela.parentElement.scrollLeft = 0;
}

function mostrarTransferencia(exibir) {
    for (const option of $('loja').options) {
        if (['FCL1', 'FCL3'].includes(option.value)) option.hidden = option.disabled = !exibir;
    }
    if (!exibir && ['FCL1', 'FCL3'].includes($('loja').value)) $('loja').value = 'BCS';
    selecionarLoja();
    document.body.classList.toggle('transferencia-oculta', !exibir);
    $('btn-toggle-transferencia').setAttribute('aria-pressed', exibir);
}

function focar(input) {
    if (!input) return;
    if (compacto.matches && input.closest('td')) {
        const valor = input.dataset.loja || 'custos';
        if ($('loja').value !== valor) {
            $('loja').value = valor;
            selecionarLoja();
        }
    }
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    input.select();
}

function validar(exportar = false) {
    let erro = corpo.querySelector('input:invalid');
    if (!erro && exportar) erro = Array.from(linhas.values()).find(l => l.total.pendente)?.fator;
    if (!erro) return true;
    limparFiltros();
    if (erro.closest('.transferencia')) mostrarTransferencia(true);
    focar(erro);
    if (erro.validity.valid) avisar('Informe as unidades por caixa para exportar este produto.');
    else erro.reportValidity();
    return false;
}

function limparFiltros() {
    $('campo-busca').value = '';
    apenasLancados = false;
    $('btn-filtrar').setAttribute('aria-pressed', false);
    filtrar();
}

// Histórico. Pedidos antigos não têm cópia dos produtos.
function pedidosSalvos() {
    const lista = ler('gp_pedidos_salvos', []);
    if (!Array.isArray(lista)) throw Error('Não foi possível ler os pedidos salvos.');
    return lista;
}

function salvarPedidoAtual() {
    if (!validar(true)) return;
    const itens = Pedido.produtosDoPedido(produtos, quantidades);
    if (!itens.length) return avisar('Lance uma quantidade antes de salvar.');
    const nome = prompt('Nome do pedido:')?.trim();
    if (!nome) return;
    const pedidos = pedidosSalvos();
    const antigo = pedidos.find(p => p.nome === nome);
    if (antigo && !confirm(`Substituir o pedido “${nome}”?`)) return;
    const agora = new Date().toISOString();
    const pedido = {
        nome, dataCriacao: antigo?.dataCriacao || agora, dataModificacao: agora,
        quantidades: { ...quantidades }, produtos: itens.map(p => ({ ...p })),
        resumo: Pedido.resumo(itens.map(p => Pedido.calcular(p, quantidades)))
    };
    if (antigo) Object.assign(antigo, pedido);
    else pedidos.push(pedido);
    if (!gravar('gp_pedidos_salvos', pedidos)) return;
    atualizarListaPedidosSalvos();
    avisar('Pedido salvo neste navegador.');
}

function substituirQuantidades(mapa) {
    if (!gravar('gp_quantidades', mapa)) return;
    quantidades = { ...mapa };
    limparFiltros();
    montarTabela();
    mostrarArquivos([]);
    if ($('btn-toggle-transferencia').classList.contains('com-dados')) mostrarTransferencia(true);
    $('campo-busca').focus();
}

function acaoPedido(nome, acao) {
    const pedidos = pedidosSalvos();
    const pedido = pedidos.find(p => p.nome === nome);
    if (!pedido) {
        atualizarListaPedidosSalvos();
        return avisar('Pedido não encontrado.');
    }
    if (acao === 'excluir') {
        if (confirm(`Excluir o pedido “${nome}”?`) && gravar('gp_pedidos_salvos', pedidos.filter(p => p !== pedido))) {
            atualizarListaPedidosSalvos();
            avisar('Pedido excluído.');
        }
    } else if (acao === 'carregar') {
        Pedido.produtosDoPedido(produtos, pedido.quantidades);
        if (confirm(`Substituir o pedido atual pelas quantidades de “${nome}”? Serão usados os preços e fatores do cadastro atual.`)) {
            substituirQuantidades(pedido.quantidades);
        }
    } else {
        const itens = Pedido.produtosDoPedido(pedido.produtos || produtos, pedido.quantidades);
        const sufixo = nome.replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(0, 80);
        exportarTxt(itens, pedido.quantidades, false, sufixo, !pedido.produtos);
    }
}

function botaoPedido(pedido, acao, classe, rotulo, icone) {
    const botao = document.createElement('button');
    botao.className = classe;
    botao.textContent = rotulo;
    botao.setAttribute('aria-label', (rotulo || 'Excluir') + ' · ' + pedido.nome);
    botao.title = rotulo || 'Excluir pedido';
    if (icone) inserirIcone(botao, icone);
    botao.addEventListener('click', () => executar(() => acaoPedido(pedido.nome, acao)));
    return botao;
}

function atualizarListaPedidosSalvos() {
    const container = $('lista-pedidos-salvos');
    const pedidos = pedidosSalvos().sort((a, b) => new Date(b.dataModificacao) - new Date(a.dataModificacao));
    $('n-salvos').textContent = pedidos.length;
    container.replaceChildren();
    container.scrollTop = 0;
    if (!pedidos.length) {
        const vazio = document.createElement('p');
        vazio.className = 'vazio';
        vazio.textContent = 'Nenhum pedido salvo neste navegador.';
        container.append(vazio);
        return;
    }
    for (const pedido of pedidos) {
        const item = document.createElement('article');
        item.className = 'pedido';
        const info = document.createElement('div');
        const titulo = document.createElement('h3');
        titulo.textContent = pedido.nome;
        const data = document.createElement('time');
        data.textContent = new Date(pedido.dataModificacao).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        data.title = 'Criado em ' + new Date(pedido.dataCriacao).toLocaleString('pt-BR');
        titulo.append(data);
        const descricao = document.createElement('p');
        try {
            const itens = Pedido.produtosDoPedido(pedido.produtos || produtos, pedido.quantidades);
            const r = Pedido.resumo(itens.map(p => Pedido.calcular(p, pedido.quantidades)));
            descricao.textContent = `${r.totalProdutos} ${r.totalProdutos === 1 ? 'produto' : 'produtos'} · ${exibir(r.totalUnidades)} unid. · ${exibir(r.totalCaixas)} cx`;
            if (!pedido.produtos) descricao.textContent += ' · Usa o cadastro atual';
        } catch (erro) { descricao.textContent = erro.message; }
        info.append(titulo, descricao);
        const acoes = document.createElement('div');
        acoes.className = 'pedido-acoes';
        acoes.append(botaoPedido(pedido, 'txt', 'btn-gerar-txt', 'Gerar TXT', 'download'),
            botaoPedido(pedido, 'carregar', 'btn-carregar', 'Carregar'),
            botaoPedido(pedido, 'excluir', 'btn-deletar perigo', '', 'trash'));
        item.append(info, acoes);
        container.append(item);
    }
}

// Prévia e download usam o mesmo conteúdo.
function baixarTxt({ nome, texto }) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
    link.href = url;
    link.download = nome;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function atualizarPrevia() {
    const arquivo = arquivos[$('arquivo').selectedIndex];
    $('output').textContent = arquivo?.texto || 'Gere um TXT para conferir o conteúdo aqui.';
    $('output').scrollTop = $('output').scrollLeft = 0;
    $('arquivo').title = arquivo?.nome || '';
}

function mostrarArquivos(lista) {
    arquivos = lista;
    $('arquivo').replaceChildren(...lista.map(a => new Option(a.nome)));
    $('arquivo').hidden = $('baixar').hidden = !lista.length;
    atualizarPrevia();
}

function exportarTxt(itens, mapa, porLoja, sufixo = '', legado = false) {
    const lista = (porLoja ? Pedido.lojas : [null]).map(loja => ({
        nome: ['pedido', loja || 'TOTAL', sufixo, dataArquivo()].filter(Boolean).join('_') + '.txt',
        texto: Pedido.gerarTxt(itens, mapa, loja)
    })).filter(a => a.texto);
    mostrarArquivos(lista);
    if (!lista.length) return avisar('Nenhuma unidade inteira para exportar.');
    lista.forEach(baixarTxt);
    if (legado) avisar('TXT gerado com os preços e fatores atuais. Pedido anterior ao histórico de preços.');
    else if (lista.length > 1) avisar('Se faltou algum arquivo, selecione a loja na prévia e baixe novamente.');
    else avisar('TXT gerado: ' + lista[0].nome);
}

function exportarAtual(porLoja) {
    if (!validar(true)) return;
    exportarTxt(Pedido.produtosDoPedido(produtos, quantidades), quantidades, porLoja);
}

async function gerarPDF() {
    if (!validar(true)) return;
    if (!Array.from(linhas.values()).some(l => l.total.unidades > 0)) return avisar('Nenhuma unidade para exportar.');
    // A biblioteca de PDF não deve bloquear o lançamento nem o TXT.
    if (!window.jspdf?.jsPDF) {
        const botao = $('btn-pdf-total');
        botao.disabled = true;
        botao.lastChild.textContent = 'Carregando…';
        try {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.onload = resolve;
                script.onerror = reject;
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
                document.head.append(script);
            });
        } catch {
            return avisar('Falha ao carregar o PDF. Confira sua conexão e tente novamente.');
        } finally {
            botao.disabled = false;
            botao.lastChild.textContent = 'Exportar PDF';
        }
        if (!validar(true)) return;
    }
    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    const horaAtual = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    doc.setFontSize(18);
    doc.text('PEDIDO HORTIFRUTI', 105, 25, { align: 'center' });
    doc.setFontSize(11);
    doc.text(`Data: ${dataAtual}`, 20, 40);
    doc.text(`Hora: ${horaAtual}`, 120, 40);

    let yPos = 55;
    let totalGeral = 0;
    let totalValor = 0;

    doc.setFontSize(9);
    doc.setFillColor(240, 240, 240);
    doc.rect(15, yPos - 5, 180, 7, 'F');
    doc.text('Código', 18, yPos);
    doc.text('Produto', 45, yPos);
    doc.text('Grupo', 85, yPos);
    doc.text('Un/Cx', 110, yPos);
    doc.text('Custo Un.', 125, yPos);
    doc.text('Qtd Total', 150, yPos);
    doc.text('Valor Total', 170, yPos);
    yPos += 7;

    produtos.forEach(p => {
        const totalCalculado = linhas.get(String(p.codigo)).total.unidades;
        if (totalCalculado > 0) {
            const valorTotal = totalCalculado * p.custoUnidade;
            totalGeral += totalCalculado;
            totalValor += valorTotal;
            doc.text(p.codigo, 18, yPos);
            doc.text(p.nome.substring(0, 18), 45, yPos);
            doc.text(p.grupo, 85, yPos);
            doc.text(p.fator.toString(), 110, yPos);
            doc.text(formatarMoeda(p.custoUnidade), 125, yPos);
            doc.text(totalCalculado.toString(), 150, yPos);
            doc.text(formatarMoeda(valorTotal), 170, yPos);
            yPos += 7;
            if (yPos > 270) { doc.addPage(); yPos = 25; }
        }
    });

    if (yPos > 236) { doc.addPage(); yPos = 25; }
    yPos += 5;
    doc.line(15, yPos, 195, yPos);
    yPos += 7;
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('TOTAIS:', 105, yPos);
    yPos += 7;
    doc.text(`Quantidade Total: ${totalGeral} unidades`, 105, yPos);
    yPos += 7;
    doc.text(`Valor Total: ${formatarMoeda(totalValor)}`, 105, yPos);
    yPos += 12;
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text('DETALHAMENTO POR LOJA:', 20, yPos);
    yPos += 8;

    Pedido.lojas.forEach(loja => {
        let totalLoja = 0;
        let valorLoja = 0;
        produtos.forEach(p => {
            const totalUnidadesLoja = Pedido.calcular(p, quantidades, loja).unidades;
            if (totalUnidadesLoja > 0) {
                totalLoja += totalUnidadesLoja;
                valorLoja += totalUnidadesLoja * p.custoUnidade;
            }
        });

        if (totalLoja > 0) {
            doc.setFontSize(9);
            doc.text(`${loja}: ${Math.round(totalLoja)} unidades - ${formatarMoeda(valorLoja)}`, 25, yPos);
            yPos += 6;
            if (yPos > 270) { doc.addPage(); yPos = 25; }
        }
    });

    const nomeArquivo = `pedido_hortifruti_${dataArquivo()}.pdf`;
    doc.save(nomeArquivo);
    avisar('PDF gerado: ' + nomeArquivo);
}

function custoNovoProduto() {
    const fator = Number($('novo-fator').value);
    const custo = fator > 0 ? Number($('novo-custo-caixa').value) / fator : 0;
    $('novo-custo-unidade').value = formatarMoeda(custo);
    return custo;
}

function adicionarProduto(evento) {
    evento.preventDefault();
    const codigo = $('novo-codigo').value.trim();
    const nome = $('novo-nome').value.trim().toUpperCase();
    if (!nome || linhas.has(codigo)) {
        $('aviso-produto').textContent = nome ? 'Este código já está cadastrado.' : 'Informe o nome do produto.';
        return;
    }
    const fator = Number($('novo-fator').value);
    const custoCaixa = Number($('novo-custo-caixa').value);
    const produto = { codigo, nome, grupo: $('novo-grupo').value.trim().toUpperCase(),
        fator, custoCaixa, custoUnidade: custoNovoProduto() };
    if (!gravar('gp_produtos', [...produtos, produto])) {
        $('aviso-produto').textContent = 'Não foi possível salvar no navegador.';
        return;
    }
    produtos.push(produto);
    gravar('gp_ultimos_valores', { fator, custoCaixa });
    $('form-produto').reset();
    $('produtos').close();
    limparFiltros();
    $('campo-busca').value = codigo;
    montarTabela();
    focar(primeiroCampo(linhas.get(codigo).tr));
    avisar('Produto cadastrado.');
}

async function importarCSV(arquivo) {
    const dados = (await arquivo.text()).split(/\r?\n/).filter(l => l.trim()).slice(1);
    const adicionados = [];
    const codigos = new Set(linhas.keys());
    for (const linha of dados) {
        const colunas = linha.split(';').map(c => c.trim());
        const [grupo, codigo, nome] = colunas;
        if (colunas.length !== 6 || !nome || !/^\d{1,13}$/.test(codigo) || codigos.has(codigo)) continue;
        const valores = colunas.slice(3).map(c => Number(c.replace(',', '.')));
        if (valores.some(n => !Number.isFinite(n) || n < 0)) continue;
        const [fator, custoCaixa, custoUnidade] = valores;
        adicionados.push({ grupo: grupo.toUpperCase(), codigo, nome: nome.toUpperCase(), fator, custoCaixa, custoUnidade });
        codigos.add(codigo);
    }
    if (adicionados.length) {
        if (!gravar('gp_produtos', produtos.concat(adicionados))) throw Error('Não foi possível salvar os produtos.');
        const { fator, custoCaixa } = adicionados.at(-1);
        gravar('gp_ultimos_valores', { fator, custoCaixa });
        produtos.push(...adicionados);
        montarTabela();
    }
    $('aviso-produto').textContent = `Adicionados: ${adicionados.length}. Duplicados ou inválidos: ${dados.length - adicionados.length}.`;
}

function primeiroCampo(tr) {
    if (compacto.matches) {
        if ($('loja').value === 'custos') return tr?.querySelector('.fator');
        return tr?.querySelector('.cx:not([hidden]) input');
    }
    const seletor = document.body.classList.contains('transferencia-oculta') ? '.cx:not(.transferencia)' : '.cx';
    return tr?.querySelector(seletor + ' input');
}

function atalhos(evento) {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || $('produtos').open) return;
    const alvo = evento.target;
    if (evento.key === '/' && !alvo.matches('input,select,textarea')) {
        evento.preventDefault();
        $('campo-busca').focus();
        $('campo-busca').select();
    } else if (evento.key === 'Enter' && alvo === $('campo-busca')) {
        focar(primeiroCampo(corpo.querySelector('tr:not([hidden])')));
    } else if (evento.key === 'Enter' && corpo.contains(alvo) && alvo.matches('input')) {
        evento.preventDefault();
        const direcao = evento.shiftKey ? 'previousElementSibling' : 'nextElementSibling';
        let tr = alvo.closest('tr')[direcao];
        while (tr?.hidden) tr = tr[direcao];
        if (tr) focar(tr.cells[alvo.closest('td').cellIndex].querySelector('input'));
    } else if (evento.key === 'Escape' && corpo.contains(alvo)) {
        $('campo-busca').focus();
        $('campo-busca').select();
    }
}

function executar(acao) {
    try { acao(); }
    catch (erro) { avisar(erro.message); }
}

function iniciar() {
    document.querySelectorAll('[data-icon]').forEach(el => inserirIcone(el, el.dataset.icon));
    for (const loja of Pedido.lojas) $('loja').add(new Option('Loja ' + loja, loja));
    $('loja').add(new Option('Custos e Un/Cx', 'custos'));
    $('loja').value = 'BCS';
    $('loja').onchange = selecionarLoja;
    compacto.addEventListener('change', selecionarLoja);
    mostrarTransferencia(false);
    renderizarCabecalho();
    montarTabela();
    executar(atualizarListaPedidosSalvos);
    corpo.addEventListener('input', editar);
    corpo.addEventListener('focusout', e => {
        if (apenasLancados && !e.target.closest('tr').contains(e.relatedTarget)) {
            const tr = e.target.closest('tr');
            tr.hidden = !tr.classList.contains('lancado');
            $('sem-resultados').hidden = !!corpo.querySelector('tr:not([hidden])');
        }
    });
    document.addEventListener('keydown', atalhos);
    $('campo-busca').addEventListener('input', filtrar);
    $('btn-filtrar').onclick = () => {
        apenasLancados = !apenasLancados;
        $('btn-filtrar').setAttribute('aria-pressed', apenasLancados);
        filtrar();
    };
    $('btn-toggle-transferencia').onclick = () => mostrarTransferencia(document.body.classList.contains('transferencia-oculta'));
    $('btn-txt-total').onclick = () => executar(() => exportarAtual(false));
    $('btn-txt-loja').onclick = () => executar(() => exportarAtual(true));
    $('btn-pdf-total').onclick = () => gerarPDF().catch(() => avisar('Não foi possível gerar o PDF.'));
    $('btn-salvar-pedido').onclick = () => executar(salvarPedidoAtual);
    $('btn-limpar-pedido').onclick = () => {
        if (confirm('Limpar todas as quantidades? Os produtos e pedidos salvos serão mantidos.')) substituirQuantidades({});
    };
    $('arquivo').onchange = atualizarPrevia;
    $('baixar').onclick = () => baixarTxt(arquivos[$('arquivo').selectedIndex]);
    $('btn-produtos').onclick = () => {
        if (!validar()) return;
        const ultimos = restaurar('gp_ultimos_valores', {});
        $('novo-fator').value = ultimos.fator ?? '';
        $('novo-custo-caixa').value = ultimos.custoCaixa ?? '';
        custoNovoProduto();
        $('aviso-produto').textContent = '';
        $('produtos').showModal();
    };
    $('fechar').onclick = () => $('produtos').close();
    $('form-produto').onsubmit = adicionarProduto;
    $('form-produto').oninput = custoNovoProduto;
    $('upload-csv').onchange = async e => {
        const arquivo = e.target.files[0];
        if (!arquivo) return;
        try { await importarCSV(arquivo); }
        catch (erro) { $('aviso-produto').textContent = erro.message; }
        e.target.value = '';
    };
}

iniciar();
