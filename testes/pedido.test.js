const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcular, resumo, gerarTxt, produtosDoPedido } = require('../js/pedido.js');

const fruta = { codigo: '310100', nome: 'ABACATE', fator: 20, custoUnidade: 6 };
const mapa = { '310100::BCS::cx': '2', '310100::SJN::un': '5' };

test('converte avulsas de outra loja em caixas', () => {
    const item = calcular(fruta, mapa);
    assert.equal(item.unidades, 45);
    assert.equal(item.caixas, 2.25);
    assert.equal(calcular(fruta, mapa, 'SJN').caixas, 0.25);
});

test('calcula caixas antes de arredondar unidades e inclui transferências', () => {
    const item = calcular(fruta, { ...mapa, '310100::FCL3::cx': '0.12', '310100::FCL1::cx': '0.5' });
    assert.equal(item.unidades, 57);
    assert.equal(item.caixas, 2.87);
});

test('resumo soma os equivalentes de cada produto, ignorando os vazios', () => {
    const outro = { ...fruta, codigo: '123', fator: 10 };
    assert.deepEqual(resumo([calcular(fruta, mapa), calcular(outro, { '123::MEP::un': '3' }), calcular(outro, {})]),
        { totalProdutos: 2, totalUnidades: 48, totalCaixas: 2.55 });
});

test('TXT mantém 13 + 6 + 6 dígitos, total e por loja', () => {
    assert.equal(gerarTxt([fruta], mapa), '0000000310100000045000600\n');
    assert.equal(gerarTxt([fruta], mapa, 'BCS'), '0000000310100000040000600\n');
    assert.equal(gerarTxt([fruta], mapa, 'FCL4'), '');
    assert.equal(gerarTxt([{ ...fruta, custoUnidade: 1.005 }], mapa).slice(-7), '000101\n');
});

test('usa produtos salvos mesmo após alterar cadastro e pedido atual', () => {
    const catalogo = [{ ...fruta }];
    const salvo = JSON.parse(JSON.stringify({ produtos: produtosDoPedido(catalogo, mapa), quantidades: mapa }));
    catalogo[0].custoUnidade = 10;
    catalogo[0].fator = 12;
    assert.equal(gerarTxt(salvo.produtos, salvo.quantidades), '0000000310100000045000600\n');
    assert.notEqual(gerarTxt(catalogo, mapa), gerarTxt(salvo.produtos, salvo.quantidades));
});

test('sem fator, mantém avulsas e impede exportar caixas sem conversão', () => {
    const semFator = { ...fruta, fator: 0 };
    assert.equal(calcular(semFator, mapa).caixas, null);
    assert.equal(calcular(semFator, mapa).unidades, null);
    assert.equal(gerarTxt([semFator], mapa, 'SJN'), '0000000310100000005000600\n');
    assert.throws(() => gerarTxt([semFator], mapa), /Un\/Cx/);
});

test('avisa se faltar produto antigo ou se uma linha exceder o formato', () => {
    assert.throws(() => produtosDoPedido([], mapa), /310100/);
    assert.throws(() => gerarTxt([fruta], { '310100::BCS::un': '1000000' }), /formato/);
    assert.throws(() => gerarTxt([{ ...fruta, custoUnidade: 10000 }], mapa), /formato/);
});
