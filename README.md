# Pedido Hortifruti

Abra `index.html` no navegador. O lançamento, o histórico e o TXT funcionam sem instalação nem servidor. A primeira exportação de PDF precisa de internet para carregar o jsPDF.

## Lançamento

- Busque por nome ou código, com ou sem acentos. A tecla `/` abre a busca quando o foco está fora dos campos.
- Na busca, pressione Enter para ir à primeira caixa. Na grade, Enter desce uma linha, Shift + Enter sobe, Tab avança para o próximo campo e Esc volta à busca.
- Use **Só lançados** para conferir os itens do pedido. **Transferências** mostra FCL3 e FCL1. Um ponto verde indica quantidades nessas lojas. Ocultar uma loja ou um produto mantém seus lançamentos nos totais e nos arquivos.
- No celular, selecione a loja ou **Custos e Un/Cx** no campo **Ver**. Os totais incluem todas as lojas.
- **Total unid.** soma caixas × Un/Cx e unidades avulsas. O arredondamento para unidades inteiras ocorre uma vez por produto em cada arquivo.
- **Total cx** soma as caixas e as avulsas divididas por Un/Cx. Com 20 unidades por caixa, 2 caixas e 5 avulsas equivalem a 45 unidades ou 2,25 caixas. A tela exibe até duas casas decimais. O resumo soma os equivalentes de cada produto antes de arredondar.
- Um traço indica que falta o fator para a conversão. Quando há caixas lançadas, preencha Un/Cx antes de salvar ou exportar. Só avulsas podem ser exportadas sem o fator.

## Pedidos salvos

O rascunho fica no navegador. **Salvar pedido** cria uma cópia com nome, quantidades, fatores e preços dos produtos lançados. Para atualizar uma cópia, salve com o mesmo nome e confirme a substituição.

- **Gerar TXT** em um pedido salvo baixa o total daquela cópia e atualiza a prévia sem trocar o pedido em edição. Cópias antigas têm apenas quantidades e usam o cadastro atual, conforme indicado na lista.
- **Carregar** substitui as quantidades do rascunho após confirmação e usa os preços e fatores atuais para o novo lançamento.
- **Limpar pedido** zera o rascunho e mantém produtos e cópias salvas.

Os dados dependem do navegador, perfil e endereço de acesso. Para continuar vendo o histórico, atualize os arquivos no mesmo local e use o mesmo perfil. Abrir uma cópia em outra pasta pode criar um armazenamento separado. Limpar os dados do site pode apagar os pedidos.

## Exportação

**Gerar TXT total** baixa um arquivo. **TXT por loja** baixa um por loja com unidades a exportar. Se o navegador bloquear downloads múltiplos, escolha o arquivo na prévia e use o botão de download. A prévia mostra o último arquivo gerado até uma nova geração ou troca de pedido.

Cada linha tem 25 dígitos preenchidos com zeros à esquerda e uma quebra de linha (LF). São 13 para o código, 6 para as unidades e 6 para o custo unitário em centavos. O TXT não inclui cabeçalho nem coluna extra de caixas. Como cada arquivo arredonda separadamente, quantidades fracionárias podem produzir diferença entre a soma por loja e o total consolidado.

O PDF contém produtos, quantidades, valores e o detalhamento por loja.

## Cadastro e CSV

Em **Produtos**, cadastre um item manualmente ou importe um CSV em UTF-8 com cabeçalho e seis campos separados por ponto e vírgula. Use códigos numéricos de até 13 dígitos. O importador aceita decimais com vírgula ou ponto e ignora códigos já cadastrados e linhas inválidas.

```csv
GRUPO;CODIGO;NOME;FATOR;CUSTOCAIXA;CUSTOUNIDADE
FRUTAS;310100;ABACATE;20;120.00;6.00
LEGUMES;310103;ABOBRINHA VERDE;15;40,00;2,67
```

## Manutenção

- `js/banco_de_dados.js` contém o cadastro inicial.
- `js/pedido.js` define lojas, cálculos e o formato TXT.
- `js/app.js` controla interface, arquivos e persistência em `gp_produtos`, `gp_quantidades`, `gp_ultimos_valores` e `gp_pedidos_salvos`.
- `estilos.css` define o layout. Para executar os testes de cálculo e exportação, rode `node --test` na raiz do projeto com Node.js 20 ou superior.

Uso interno.
