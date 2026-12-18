// Regras compartilhadas pela grade, pelo histórico e pelas exportações.
const Pedido = (() => {
    const lojas = ['FCL3', 'FCL1', 'BCS', 'SJN', 'FCL2', 'MEP', 'FCL4'];

    function calcular(produto, quantidades, loja) {
        let cx = 0, un = 0;
        for (const id of loja ? [loja] : lojas) {
            const chave = produto.codigo + '::' + id;
            cx += Number(quantidades[chave + '::cx'] || 0);
            un += Number(quantidades[chave + '::un'] || 0);
        }
        const fator = Number(produto.fator);
        const pendente = cx > 0 && !(fator > 0);
        // Só arredondar no final. A conversão usa as quantidades originais.
        const unidades = pendente ? null : Math.round(Number((cx * fator + un).toFixed(9)));
        const caixas = un === 0 ? cx : fator > 0 ? cx + un / fator : null;
        return { ativo: cx > 0 || un > 0, pendente, unidades, caixas, cx, un };
    }

    function resumo(itens) {
        let totalProdutos = 0, totalUnidades = 0, totalCaixas = 0;
        for (const item of itens) {
            if (!item.ativo) continue;
            totalProdutos++;
            totalUnidades = totalUnidades === null || item.unidades === null ? null : totalUnidades + item.unidades;
            totalCaixas = totalCaixas === null || item.caixas === null ? null : totalCaixas + item.caixas;
        }
        return { totalProdutos, totalUnidades, totalCaixas };
    }

    function produtosDoPedido(catalogo, quantidades) {
        const codigos = new Set(Object.keys(quantidades)
            .filter(k => Number(quantidades[k]) > 0).map(k => k.split('::')[0]));
        const lista = catalogo.filter(p => codigos.delete(String(p.codigo)));
        if (codigos.size) throw Error('Produto fora do cadastro: ' + [...codigos].join(', '));
        return lista;
    }

    function gerarTxt(lista, quantidades, loja) {
        let texto = '';
        for (const produto of lista) {
            const { ativo, unidades, pendente } = calcular(produto, quantidades, loja);
            if (!ativo) continue;
            if (pendente) throw Error('Informe Un/Cx para ' + produto.nome + ' antes de exportar.');
            if (unidades === 0) continue;
            const centavos = Math.round(Number((produto.custoUnidade * 100).toFixed(8)));
            const codigo = String(produto.codigo);
            if (!/^\d{1,13}$/.test(codigo) || !Number.isInteger(unidades) || unidades < 0 || unidades > 999999 ||
                !Number.isInteger(centavos) || centavos < 0 || centavos > 999999) {
                throw Error('Confira o código, a quantidade e o preço de ' + produto.nome + '. Valores fora do formato TXT.');
            }
            texto += codigo.padStart(13, '0') + String(unidades).padStart(6, '0') + String(centavos).padStart(6, '0') + '\n';
        }
        return texto;
    }

    return { lojas, calcular, resumo, produtosDoPedido, gerarTxt };
})();

if (typeof module !== 'undefined') module.exports = Pedido;
