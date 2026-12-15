# OFFsets – Gestor da coleção Lego

App web (GitHub Pages) para gerir os sets Lego da coleção pessoal e os que estão para venda.
Os dados ficam guardados no próprio dispositivo (localStorage). Liga-se à API do Rebrickable para preencher automaticamente nome, tema, subtema, ano, número de peças, minifiguras e imagem do set.

## Publicar
1. Cria um repositório (ex.: `OFFsets`) na conta `offbricks`.
2. Envia todos os ficheiros deste zip para a raiz do repositório.
3. O logótipo OFFbricks do rodapé já vem incluído (`logo-offbricks.png` e `logo-offbricks-claro.png` para o modo escuro).
4. Settings → Pages → Branch `main` / pasta `/ (root)` → Save.
5. Abre `https://offbricks.github.io/OFFsets/` e, nas Definições (roda dentada), cola a chave da API do Rebrickable.

## Preço no lançamento (Brickset, via Cloudflare)
O Brickset não deixa a app ligar-se diretamente a partir do navegador, por isso usa-se um pequeno intermediário gratuito na Cloudflare (ficheiro `brickset-worker.js`). A chave do Brickset fica guardada na Cloudflare e não na app.

1. Criar conta gratuita em https://dash.cloudflare.com
2. Workers & Pages → Create → Worker ("Hello World") → nome `offsets-brickset` → Deploy.
3. Edit code → apagar tudo → colar o conteúdo de `brickset-worker.js` → Deploy.
4. Settings → Variables and Secrets → Add → tipo **Secret**, nome `BRICKSET_KEY`, valor = chave do Brickset → Deploy.
5. Copiar o endereço do worker (ex.: `https://offsets-brickset.NOME.workers.dev`).
6. Testar no navegador: abrir esse endereço com `?method=checkKey` no fim. Deve aparecer `"status":"success"`.
7. Na app: Definições → "Endereço do intermediário (Cloudflare)" → colar o endereço → Guardar e testar.

No mesmo pedido, a app guarda também as datas de venda na LEGO (com a indicação "Descontinuado"), a idade recomendada, as dimensões e o peso da caixa e o código de barras. O botão "Ver instruções (LEGO)" abre a página de instruções do set no site da LEGO.

O intermediário só aceita pedidos de `https://offbricks.github.io` (linha `ORIGENS` no início do ficheiro) e guarda as respostas 30 dias para poupar as 100 pesquisas diárias.

### Preços do BrickLink (pelo mesmo intermediário, desde a V8.6.4)
O BrickLink também não aceita pedidos diretos do navegador, por isso usa o mesmo intermediário. Aqui as chaves ficam na app (Definições → Preços do BrickLink) e não na Cloudflare: a app assina cada pedido (OAuth 1.0) e o intermediário só o passa ao BrickLink.

1. No BrickLink: My BrickLink → Settings → API (https://www.bricklink.com/v2/api/register_consumer.page) → registar e criar um Access Token com o IP **0.0.0.0** (os pedidos saem da Cloudflare, que muda de endereço). Ficam 4 códigos: Consumer Key, Consumer Secret, Token Value e Token Secret.
2. Na Cloudflare, atualizar o código do worker: Workers & Pages → `offsets-brickset` → Edit code → apagar tudo → colar o `brickset-worker.js` novo → Deploy. O Brickset continua a funcionar igual.
3. Na app: Definições → Preços do BrickLink → escrever os 4 códigos → Guardar e testar.

O intermediário só deixa passar pedidos da app e só leituras do catálogo e dos preços (`/items`, `/colors`, `/categories`).


### Brick Owl (Ref. BrickLink das minifiguras, desde a V8.7.5)
O Rebrickable não dá a referência BrickLink das minifiguras pela API (só no site). O Brick Owl dá: tem uma lista que junta, para cada minifigura, a referência Rebrickable (fig-…) e a BrickLink. Usa o mesmo intermediário; a chave fica na Cloudflare.
1. No Brick Owl (conta grátis): https://www.brickowl.com/user/api_keys → criar uma chave da API.
2. Na Cloudflare: Workers & Pages → `offsets-brickset` → Edit code → apagar tudo → colar o `brickset-worker.js` novo → Deploy.
3. Settings → Variables and Secrets → Add → tipo **Secret**, nome `BRICKOWL_KEY`, valor = chave do Brick Owl → Deploy.
4. Na app: Definições → Preços do BrickLink → Brick Owl → **Testar o Brick Owl** (deve dizer quantas minifiguras conhece). Também se pode abrir à mão `ENDEREÇO-DO-WORKER/?method=bofig`.
- O worker guarda as 2 listas do Brick Owl 1 dia (o Brick Owl dá 100 pedidos por dia a estas listas) e só devolve à app as minifiguras pedidas (`?method=bofig&ids=fig-…,fig-…`). Usa um User-Agent próprio, como o Brick Owl pede. Menção ao Brick Owl nas Definições, como pedem as regras deles.
- Preços do Brick Owl (V8.7.7): `?method=boprice&type=SET|MINIFIG|PART&no=…&color=…&boid=…`. O worker encontra o BOID (`catalog/id_lookup`; peças: BOID + cor do `catalog/color_list` pelo nome BrickLink), pede `catalog/price_history` (guardado 12 h) e converte de libras para euros com o câmbio do BCE (guardado 1 dia; se falhar, devolve em libras).
- Em dezembro de 2026 o Brick Owl liga cerca de 8 100 minifiguras do Rebrickable à BrickLink (mais nas recentes); as outras continuam pelo set (V8.7.3) ou à mão (V8.7.4).
## Minifiguras
Ao procurar um set no Rebrickable, a app guarda a lista das minifiguras. Na ficha pode marcar-se as que faltam. O separador Minifiguras mostra todas as minifiguras da coleção, com a quantidade e os sets de onde vêm. Para os sets registados antes, usar "Ir buscar minifiguras" (no separador Minifiguras ou nas Definições).

## Ficha da minifigura
No separador Minifiguras, tocar no nome ou na referência abre a ficha da minifigura (bloqueada até tocar em Editar): tema, subtema e ano (preenchidos a partir dos sets onde aparece), peças da minifigura, destino (Coleção / Para venda / Vendida), estado, nº interno opcional (a mesma numeração dos sets, sem repetir), localização, preço de compra, valor atual, "Vendida por" e datas. Sem data de aquisição fica a de hoje; a data de venda fica a de hoje ao preencher "Vendida por" ou escolher "Vendida". Tocar na imagem mostra-a em ecrã inteiro. Quando a minifigura só aparece em 1 ou 2 sets, os sets aparecem em caixas lado a lado; com mais, aparece "Também aparece em…". As fichas das minifiguras entram na cópia de segurança (JSON).

## Adicionar minifiguras soltas
No separador Minifiguras, o botão passa a "+ Adicionar minifigura". Escreve-se a ref. Rebrickable (fig-…), a ref. BrickLink (cas065) ou o nome e "Procurar na NET" preenche nome, imagem, tema, subtema e ano a partir do Rebrickable (a ref. BrickLink usa a pesquisa do Rebrickable, que pode não a encontrar; nesse caso usar o nome). O nº interno das minifiguras é M + número (escreve-se só o número; a app põe o M) e não se pode repetir. As minifiguras soltas podem ser eliminadas na ficha (em Editar).

## Peças em falta
Na ficha de cada set, "Ver peças do set" mostra o inventário do Rebrickable. Em Editar, "Marcar peças em falta" permite indicar quantas faltam de cada peça (as sobresselentes ficam de fora). Ao marcar peças em falta, o set passa a "Completo: Não".

## Importar do Rebrickable
Definições → Importar do Rebrickable: entra-se com o utilizador e a palavra-passe do Rebrickable (não ficam guardados), escolhem-se as listas, o destino e o estado. Não duplica sets que já estejam na app. Pode trazer também as peças perdidas.

## Minifiguras noutros sets
No separador Minifiguras ("Também aparece em…") e na ficha (botão "Sets" de cada minifigura) vê-se em que sets a minifigura aparece, com a indicação "Tenho" nos que estão na coleção.

## Separador "Peças em falta"
Lista todas as peças em falta dos sets que tens, ordenadas por referência e depois por cor, com os sets onde faltam (tocar abre a ficha). O ✓ ao lado de cada set marca a peça como encontrada; se era a última peça em falta desse set, o set passa a "Completo".

## Datas manuais e Descontinuado
Quando o Brickset não tem datas de venda para um set, a ficha (em Editar) mostra "Lançado em" e a opção "Descontinuado" para preencher à mão.

## Atualização gradual do Brickset
Definições → Atualização gradual do Brickset: com a opção ativa, sempre que a app abre revê alguns sets (até ao limite diário, ajustável; por omissão 100), preenche preços no lançamento que faltem e deteta sets que passaram a descontinuados. Cada set é revisto de 30 em 30 dias. "Atualizar agora" corre logo.

## OFFspares (dentro do OFFsets)
O botão "OFFspares" no topo abre a página `spares.html`: descobrir de que set vêm peças extra a partir de uma foto (Brickognize + Rebrickable) e ver as peças extra de um set. Usa a chave do Rebrickable das Definições do OFFsets e não altera nada na coleção; só mostra "Tens este set!" quando um set encontrado já está registado. "← OFFsets" volta à app.

## OFFcolours (cores LEGO)
O botão "OFFcolours" no topo abre `cores.html`: lista de todas as cores LEGO (vinda do Rebrickable, guardada 30 dias no telemóvel), com amostra, nome BrickLink/Rebrickable em destaque, nome oficial LEGO e número, nome em português e código hexadecimal. Tem pesquisa, filtro (sólidas, transparentes, metálicas/especiais) e ordenação; tocar numa cor copia o código. Usa a chave do Rebrickable do OFFsets.

"Identificar cor pela câmara": modo **Ao vivo** (aponta-se a mira à peça, com flash se o telemóvel o permitir, e a app mostra a cor LEGO mais parecida e duas alternativas) e modo **Fotografia** (tira-se uma foto e toca-se em cada peça). "Calibrar com branco" (apontar a uma folha ou peça branca) corrige a luz e melhora bastante o resultado. Por omissão só compara com cores sólidas comuns; há opções para incluir transparentes e acabamentos especiais. A câmara precisa de autorização do navegador.

## Nova versão
Ao mudar a app, atualizar o número em quatro sítios: `VERSION` no `index.html`, a versão no rodapé de `spares.html` e de `cores.html`, `CACHE` no `sw.js` e `version.json`.
A app avisa quando há versão nova e propõe atualizar.

Numeração (a partir da V7.2.3): **V grande.média.pequena**. Mudanças grandes sobem o primeiro número (V8.0.0), médias o segundo (V7.3.0) e pequenas o terceiro (V7.2.4). A V7.23 passou a chamar-se V7.2.3.

## Cópias de segurança
Definições → Exportar (JSON) para guardar; Importar JSON para repor ou passar para outro dispositivo. Também exporta CSV para Excel.

## Montra (V7.0, opções na V7.2)
Botão "▶ Montra" no topo. Antes de começar pergunta:
- Mostrar: Sets, Minifiguras ou Misturados.
- Quais: Todos, Só coleção ou Só para venda (os vendidos nunca entram).
- Tema: todos ou um tema.
- Sets e minifiguras sem imagem não entram na montra (V7.3).
- Ordem: Aleatória, Nº interno, Nº Lego ou Tema.
- Só para venda: opção para mostrar o preço de venda (valor atual) no fundo da foto.
As escolhas ficam guardadas para a vez seguinte.
- Deslizar para a esquerda passa à seguinte e para a direita volta à anterior (no computador usam-se as setas).
- Toque duplo numa foto dá um gosto (♥). Os gostos ficam só em memória até fechares a app.
- Sair: ✕, deslizar para baixo, botão Voltar ou Esc. Se houver gostos, aparece primeiro o resultado.
- Símbolo no canto inferior direito da foto: N (verde) = novo; U (laranja) = usado; E (roxo) = exposição.

## V7.6
- Minifiguras repetidas: adicionar uma minifigura que já tens cria mais um exemplar solto (chave fig-xxxx~2, ~3…), com nº interno obrigatório (V7.7: tens de o escrever).
- Set vendido: as minifiguras com ficha que só estavam nesse set passam a "Vendida" e saem da Montra. Se a venda for anulada, voltam ao destino anterior.

## V7.8 – nº interno das minifiguras
- Minifigura que veio com um set: o nº é automático no formato SET-nº interno do set (ex.: 21241-23). Se estiver em vários sets, aparecem todos. Não usa número M.
- Minifigura solta (adicionada à mão): número M. É obrigatório quando é "Para venda" ou quando já tens outro exemplar; na coleção é opcional.

## V7.9 – uma ficha por exemplar
- Cada minifigura que vem num set tem ficha própria por exemplar (chave fig-xxxx@<id do set>#n), com nº SET-nº interno (ex.: 6086-2; se o set tiver 2 iguais: 6086-2/1 e 6086-2/2).
- O destino e o estado vêm do set por omissão; podem ser mudados em cada ficha.
- As fichas antigas (uma por minifigura) passam automaticamente para o primeiro exemplar; os outros exemplares recebem só nome, foto, tema, subtema e ano.

## V7.10
- Ao apagar o "Vendido por" (sets) ou o "Vendida por" (minifiguras), o destino volta ao que estava antes da venda (guardado em prevDest). Sets vendidos antes desta versão voltam a "Para venda".

## V7.11
- "N exemplares" e a caixa de exemplares deixam de contar os sets vendidos.
- Procurar na NET já não apaga o subtema quando o Rebrickable falha.
- Botão temporário no separador Todos: "Repor temas e subtemas" (preenche só o que está vazio, a partir do Rebrickable).

## V7.12
- Fichas de minifiguras de sets só gravam destino, estado, tema, subtema e ano quando são diferentes dos do set; assim continuam a seguir o set. As fichas antigas iguais ao set são "soltas" automaticamente ao abrir.

## V7.13
- Quadro Minifiguras: Nos sets / Soltas – coleção / Soltas – para venda / Total.
- As minifiguras soltas contam nos valores (investido, atual, para venda; e no separador Vendidos). As dos sets não têm valor próprio.
- Montra: minifiguras de um set mostram o preço do set ("No set 6086 · 150 €"), a não ser que a ficha tenha valor próprio.

## V7.14
- Botão temporário no separador Todos: "Verificar Vendido por". Mostra os sets por vender com "Vendido por" preenchido (do tempo do "Preço de venda") e deixa escolher: passar para Valor venda, foi vendido, apagar o valor ou abrir a ficha.

## V7.15
- Vender uma minifigura que veio num set: o set passa a incompleto, a minifigura aparece como "vendida" na ficha do set e deixa de contar. O set fica com o aviso "Rever valor de venda" até guardares a ficha do set.
- Anular a venda: o set volta a completo se não lhe faltar mais nada; também pede para rever o valor.

## V7.16
- Vender à parte uma minifigura de um set: no set fica "em falta" (e marcada "vendida" na lista), o set passa a incompleto e pede para rever o valor. A ficha da minifigura passa a registo de venda (solta, vendida, com o nº do set) e conta nos Vendidos.
- Anular a venda: a minifigura volta ao set. Recuperar a minifigura: na ficha do set, pôr "Tem"; o set volta a completo e pede para confirmar o valor.

## V7.17
- Apagar um set com minifiguras com ficha: pergunta se fica com as minifiguras como soltas (com os dados todos) ou se apaga tudo. Os registos de vendas antigas ficam sempre.
- Ao abrir, as fichas esquecidas de sets já apagados são limpas.

## V7.18
- Aviso vermelho no topo quando a memória do navegador passa ~4 MB (de ~5 MB, partilhados por todas as apps em offbricks.github.io), com botão para exportar a cópia JSON.
- Se não for possível guardar, o aviso aparece logo (antes só se via nas Definições).
- Definições: mostra a memória usada.

## V7.19
- Retirados os botões temporários (Atualizar todas as minifiguras, Repor temas e subtemas, Verificar "Vendido por").

## V7.20
- O nº interno dos sets aparece sempre como "6086 - nº2" (Peças em falta, exemplares, "Também aparece em", avisos).

## V7.21
- O ficheiro CSV (Excel) passa a levar também as minifiguras (uma linha por exemplar, dos sets e soltas), numa secção "MINIFIGURAS" a seguir aos sets.

## V7.22
- "Apagar tudo" ao eliminar um set: segunda confirmação em que é preciso escrever APAGAR.
- Procurar na NET: se a resposta chegar depois de mudares de ficha, é ignorada (não vai parar ao set errado).
- Cache das fotos limitada a 1500 (apaga as mais antigas).
- Pede ao navegador armazenamento persistente e lembra de exportar a cópia JSON de 30 em 30 dias.
- Brickset: o worker guarda as respostas 7 dias (antes 30) e o Procurar na NET da ficha vai sempre buscar dados frescos (fresh=1). É preciso atualizar o código do worker na Cloudflare.

## V7.23
- Importar JSON: duas confirmações, a segunda a escrever IMPORTAR (V7.2.4).

## V7.2.3
- Nova numeração das versões: grande.média.pequena (antes V7.23).

## V7.2.4
- Importar JSON: a palavra a escrever passa a ser IMPORTAR.

## V7.2.5
- "Última cópia" nas Definições mostra só cópias verdadeiras (exportar ou copiar dados). O "Mais tarde" do lembrete passa a ser guardado à parte.

## V7.2.6
- Anular a venda de uma minifigura que não pode voltar ao set (set vendido, apagado, ou já recuperada): a app explica porquê e pergunta se fica como minifigura solta (com nº M se for para venda) ou se continua vendida.

## V7.2.7
- "Completo": a app lembra-se de quem marcou o set como incompleto (compAuto). Se foi a app, volta a completo sozinha quando já não falta nada; se foste tu (ou não se sabe, nos sets antigos), pergunta antes.

## V7.2.8
- Miniaturas dos sets nas Minifiguras: se a foto não carregar, aparece o tijolo vermelho (antes ficava o ícone de imagem partida).

## V7.3.0 – Catálogo para clientes
- No separador Para venda: "📤 Criar catálogo". Gera um link para catalogo.html com os sets para venda (número, nome, tema, preço, peças, estado/conservação, caixa, instruções, completo e foto). Os dados vão comprimidos dentro do link (depois do #): não há servidor e quem abre não vê o resto da coleção.
- Opções: título, texto, WhatsApp (botão "Tenho interesse" em cada set), tema, novos/usados/exposição, mostrar preços.
- catalogo.html tem de ir para o GitHub junto com os outros ficheiros.

## V7.3.1
- Catálogo: botão "Descarregar ficheiro HTML" cria um único ficheiro .html com os sets já desenhados (abre em qualquer navegador, mesmo sem JavaScript; as fotos vêm do Rebrickable). Pode ser enviado como documento.

## V7.3.2
- Set novo: destino e estado começam por escolher (o destino é obrigatório). Coleção = Exposição (fixo, sem outras opções). Para venda = Novo (selado) ou Usado, obrigatório escolher. Os sets de coleção antigos com outro estado passam a Exposição quando forem guardados.
- O botão tocado logo a seguir a escrever o número do set já não "foge".

## V7.3.3
- OFFcolours: o nome BrickLink é sempre o principal (sem nome BrickLink, usa o nome Rebrickable, que segue o BrickLink); o nome LEGO e o português ficam por baixo.
- "Novo (selado)" passa a "Novo".
- Sets para venda (novos ou usados) têm sempre de ter nº interno.

## V7.3.4
- Modo escuro: as peças e minifiguras marcadas em falta passam a ter fundo escuro avermelhado (antes ficava uma barra clara que escondia o texto).

## V7.4.0 – Validar peças
- Em "Marcar peças em falta", cada peça tem um botão ✓ para a dar como validada (vista). Mexer em + ou − também a valida. Mostra o progresso (Validadas X de Y), tem o filtro "Por validar" e "Recomeçar validação".
- Ao tocar em Concluído com a validação a meio, pergunta se as peças por validar ficam como em falta (todas as unidades) ou como estão. O progresso fica guardado no set.

## V7.4.1
- Lista de peças: toque em qualquer sítio da miniatura amplia a foto. O texto passa a "72 peças + 1 extra".

## V7.4.2 – Contar as peças que tens
- Em "Marcar peças em falta" o número entre − e + passa a ser quantas tens (– = ainda por contar). ✓ = tenho todas (fica verde com a quantidade completa). + conta as que tens; − tira uma (falta uma). Vermelho quando faltam peças, com "falta N".
- Usar só o − marca uma peça em falta sem começar a contagem; ao contar (✓ ou + numa peça por contar), Concluído pergunta o que fazer às peças por contar.

## V7.4.3
- "Ver peças do set" passa a "Gestor de peças do set".

## V7.4.4
- Botão temporário no separador Todos: "Validar peças dos incompletos". Marca os sets incompletos (não vendidos) para que, no Gestor de peças, todas as peças apareçam validadas (as faltas já registadas ficam). Não faz pedidos ao Rebrickable nem muda o "Completo".

## V7.4.5
- Botão flutuante azul "↑ Topo" ao lado do "+ Adicionar set": volta ao topo da página.

## V7.4.6
- Gestor de peças: ordenar por cor, referência ou quantidade (a escolha fica guardada).

## V7.4.7
- Quando falta uma peça aparece "falta 1" (antes só "falta").

## V7.4.8
- Fecho do Gestor de peças com peças por contar: as três opções passam a "Dar como em falta", "Guardar só o contado" e "Voltar à contagem", com a explicação de cada uma. Com peças por contar, a app já não dá o set como completo sozinha.

## V7.4.9
- Gestor de peças: "82 peças (46 tipos) + 2 extra" e o progresso passa a "Tenho X de 82", com a barra calculada pelas peças que tens.

## V7.4.10
- Fecho do Gestor de peças: as peças por contar ficam sempre em falta (o que não contaste é porque não tens). A pergunta tem só "Dar como em falta" e "Voltar à contagem". Para continuar noutro dia, soma com o + as que fores encontrando.

## V7.4.11
- Ficha do set, peças em falta: mostra também quantas dessa peça e cor tem o set (×3), como no Gestor de peças.

## V7.4.12
- "Recomeçar validação" passa a "Recomeçar contagem": apaga toda a contagem do set, incluindo as peças em falta (todas voltam a "–").
- Depois de recomeçar, o "Completo" do set depende só da nova contagem: tudo contado → Completo Sim; peças por contar ficam em falta → Completo Não.

## V7.4.13
- Correção: quando o Rebrickable lista a mesma peça e cor em mais de uma linha, essas linhas são agora juntas numa só (quantidades somadas). Antes misturavam-se, e o ✓ ou o + numa peça em falta podia ser ignorado (chegava a aparecer "faltam -19").
- Correção: o ✓ numa peça já contada (por exemplo, uma em falta) já não arranca a contagem do set inteiro, por isso as restantes peças não passam a ficar em falta sem querer.

## V7.4.14
- A linha de progresso do Gestor de peças passa a mostrar "Tenho X de Y · N por contar · M em falta". As três partes somam sempre o total, em vez de aparecer só um "faltam 1" que não batia certo.

## V7.4.15
- Novo texto da confirmação de "Recomeçar contagem".

## V7.4.16
- No Gestor de peças, as peças por contar mostram "0" em vez de "–". Quando a contagem começa, está tudo a zero.
- O − numa peça a 0 já não faz nada.

## V7.4.17
- A linha de progresso passa a "Tenho X de Y · faltam F/Y": quando a contagem começa faltam todas, e cada peça contada sai das faltas.
- A barra mostra as faltas a vermelho sobre fundo verde: começa toda vermelha e vai ficando verde à medida que contas.

## V7.4.18
- Novo aviso ao carregar em Concluído com peças por contar: "Ficam a faltar N peças. Se continuares a verificação noutro dia, abre o Gestor de peças e soma com o + as que fores encontrando."

## V7.4.18
- Novo aviso no fim da contagem: "Ficam a faltar N peças. Podes voltar em qualquer altura…". Conta todas as peças abaixo da quantidade pedida e aparece sempre que, ao carregar em Concluído, falta alguma.

## V7.4.19
- O botão "Marcar peças em falta" passa a chamar-se "Actualizar peças".
- No aviso de peças em falta, o botão "Dar como em falta" passa a chamar-se "Gravar".

## V7.4.20
- Minifiguras do set: o botão de estado fica verde quando tens a minifigura ("Tem" / "Tem todas") e vermelho quando falta ("Falta…" / "Faltam todas"), também em modo escuro e com a ficha bloqueada.

## V7.4.21
- Gestor de peças: "72 peças (7 tipos)" passa a "72 peças (7 referências)".

## V7.5.0
- Gestor de peças: no fim da lista há um separador "Peças extra", com as peças sobresselentes do set. Contam-se como as outras (+ / ✓), mas não entram no "Tenho X de Y", nas peças em falta nem no "Completo".
- Novo estado "Completo+": um set completo, sem peças nem minifiguras em falta e com todas as peças extra contadas. Aparece num distintivo verde no cartão, ao lado de "Completo" na ficha, no catálogo para clientes e no CSV ("Sim (Completo+)").

## V7.5.1
- Na ficha do set, tocar numa minifigura (foto ou nome) abre a imagem em grande. Os botões "Sets" e Tem/Falta funcionam como antes.

## V7.5.2
- Botão temporário "Tudo encontrado → completos" (separador Todos), com confirmação escrevendo COMPLETAR. Em todos os sets que não estão vendidos, dá todas as peças como contadas e encontradas, põe todas as minifiguras como "Tem" e passa os sets a Completo. As minifiguras vendidas de um set continuam em falta nesse set.

## V7.5.3
- Separador "Peças em falta": nova escolha para ordenar por referência, por cor ou por quantidade. A app guarda a última escolha.
- Correção: no modo escuro, os cartões das peças em falta tinham fundo branco com letra clara (a referência quase não se lia). Agora seguem as cores do tema.

## V7.5.4
- O nome passa a ser escrito "OFFbricks" em toda a app (texto alternativo do logótipo no rodapé e no catálogo).

## V7.5.5
- O botão temporário passa a ser um só, verde: "Validar peças → todos completos". Em todos os sets que não estão vendidos, dá todas as peças e minifiguras como encontradas e passa os sets a Completo. Pede para escrever COMPLETAR.

## V7.5.6
- Desfeita a V7.5.5: voltam os dois botões temporários como estavam na V7.5.4, "Validar peças dos incompletos" e "Tudo encontrado → completos".


## V7.5.7
- Volta à linha de produção (sem os preços do BrickLink da V20 temporária).
- Na ficha do set, tocar na foto do set abre a imagem em grande.

## V7.5.8
- Retirado o botão "+ Outro exemplar" da ficha do set. Para juntar outro exemplar, usa "+ Adicionar set" com o mesmo número.

## V7.5.9
- Um set com peças ou minifiguras em falta já não pode ficar Completo (as peças extra não contam). Se marcares Completo à mão, a app não deixa gravar e pede para escolheres "Não" em Completo, ou para atualizares as peças e as minifiguras.

## V7.5.10
- Nos cartões da lista de sets, as características aparecem por esta ordem: nº interno, estado, estrelas, Descontinuado, nº de exemplares (e os avisos de peças em falta ou de rever o valor). Numa linha própria, no fim: Caixa, Instruções e Completo.

## V7.5.11
- No "Gestor de peças do set" (só para ver), há agora um botão "Editar" no topo, que passa logo a "Actualizar peças" sem voltar à ficha. No topo aparecem só "Editar" e "Fechar"; ao editar, "Cancelar" e "Concluído".

## V7.5.12
- Nos cartões da lista de sets, além de "N peças em falta", aparece também "1 minifigura em falta" ou "N minifiguras em falta". O set fica incompleto, como já acontecia.

## V7.5.13
- Retirados os dois botões temporários do separador Todos: "Validar peças dos incompletos" e "Tudo encontrado → completos".

## V7.5.14
- A cópia de segurança (Exportar JSON e Copiar dados) passa a levar também a chave do Rebrickable e o endereço do intermediário do Cloudflare. Ao importar a cópia, a app repõe-nos sozinha. As cópias antigas continuam a funcionar (só não trazem estes dois dados).
- Aviso nas Definições: a cópia JSON tem a chave, por isso não deve ser enviada a outras pessoas.

## V7.6.0 – Stock de peças
- Novo separador "Stock de peças" para as peças soltas (que não pertencem a nenhum set), arrumadas em 100 gavetas.
- A lista de peças vem no ficheiro `pecas.json` (lista do BrickLink já limpa: 79 categorias, 131 categorias e subcategorias, 7672 tipos de peça, cada um com número e nome). Funciona sem internet.
- Cada categoria fica numa gaveta, e a app sabe sozinha a gaveta de cada peça. Para começar, a app pôs cada categoria principal (com as subcategorias) na sua gaveta, pela ordem da lista: 1 Aircraft, 2 Animal, 3 Antenna… (79 gavetas usadas, 21 livres).
- Mudar: tocar numa gaveta para lhe dar um nome, juntar ou tirar categorias; ou "Distribuir categorias" para escolher a gaveta de todas de uma vez. Uma gaveta pode ter várias categorias.
- Procurar peça pelo número ou pelo nome (ex.: 3005, brick 1 x 2): mostra a peça, a categoria e a gaveta. "Tenho" regista a peça no stock. Na ficha da peça podem juntar-se cores e quantidades (opcional; quantidade vazia = não contada, 999 = muitas).
- "Mostrar": todas as gavetas, só as que têm categorias, ou as peças que tenho.
- No separador "Peças em falta", as peças que tens no stock mostram "📦 Tens no stock · Gaveta 12" (e se a cor registada é a mesma). Nova escolha "Só as que tenho no stock". As peças em falta usam os números do Rebrickable; quase sempre são iguais aos do BrickLink.
- As fotos das peças vêm do BrickLink (sem cor). O stock vai na cópia de segurança (JSON) e volta ao importar.

## V7.7.0 – Peças das minifiguras
- O Gestor de peças passa a mostrar também as peças das minifiguras do set (como a LEGO conta no total). Cada minifigura tem a sua secção, com o estado: completa, incompleta (faltam algumas peças) ou em falta (falta toda).
- Atalhos em cada minifigura: "Tenho todas as peças", "Falta a minifigura toda" e "Voltou a minifigura". As peças extra das minifiguras contam como extras, nunca como faltas.
- No separador "Peças em falta" aparecem as peças das minifiguras incompletas e todas as peças das minifiguras que faltam inteiras, uma a uma. Ao marcar uma peça como encontrada, a minifigura passa de "em falta" a "incompleta".
- As minifiguras soltas também podem ser verificadas peça a peça, na ficha da minifigura.
- Nas contagens, as minifiguras incompletas contam à parte (não entram nas que tens completas). O cartão do set mostra "N minifiguras incompletas".

## V7.7.1
- Corrigido: na V7.7.0 a app parava no arranque para quem tinha minifiguras de sets com ficha própria (não aparecia o resumo do topo nem os sets).
- Se não for possível ir buscar as peças de uma minifigura ao Rebrickable, o separador "Peças em falta" já não fica a tentar sem parar.

## V7.7.2
- No Gestor de peças saem os botões "Tenho todas as peças" e "Falta a minifigura toda" de cada minifigura. As peças contam-se uma a uma; se faltarem todas as peças de uma minifigura, ela fica "em falta". O botão "Voltou a minifigura" continua.

## V7.7.3
- Sai o botão "Voltou a minifigura". Ao actualizar as peças, uma minifigura que falta inteira aparece com todas as peças a 0: com o + vais somando as que encontras. Se encontrares algumas, fica incompleta; se encontrares todas, fica completa; se ficarem todas a 0, continua em falta.
- Na ficha do set continua a dar para escolher Tem / Falta em cada minifigura.

## V7.7.4
- Actualizar peças: novo botão "Mostrar apenas as faltas", por cima de "Recomeçar contagem". Mostra só as peças que ainda faltam (as por contar também contam como faltas), também as das minifiguras.
- Enquanto contas, as peças ficam na lista; ao tocares outra vez no botão ("Actualizar as faltas") saem as que já estão completas. "Mostrar todas" volta à lista inteira.

## V7.7.5
- Corrigido: no modo escuro do telemóvel, o botão "Mostrar apenas as faltas" ficava com letras claras em fundo branco e não se lia.

## V7.7.6
- Gestor de peças: os botões "Cancelar" e "Concluído" passam a ser flutuantes (sempre visíveis no fundo do ecrã, como o "+ Adicionar set").
- Novos botões flutuantes "↑ Topo" (volta ao início da lista) e "↓ Minifiguras" (vai directo ao início da primeira minifigura, útil em sets com muitas peças).

## V7.7.7
- Gestor de peças: o botão de voltar ao topo passa a ser só uma seta (↑), no canto inferior esquerdo.

## V7.7.8
- Gestor de peças: o botão "↓ Minifiguras" passa para cima, ao lado de "Mostrar apenas as faltas". Em baixo ficam só a seta do topo, "Cancelar" e "Concluído".

## V7.7.9
- Gestor de peças: os três botões de baixo (seta do topo, "Cancelar" e "Concluído") ficam juntos, centrados por baixo da lista das peças, todos da mesma altura.

## V7.8.0
- Actualizar peças: ao tocar em "Concluído" (e em "Gravar" no resumo das peças em falta), a app grava o set e sai da ficha. Já não é preciso tocar também em "Guardar" na ficha. Se faltar escolher alguma coisa na ficha (ex.: número interno), fica na ficha com o aviso.

## V7.8.1
- Stock de peças: nova subcategoria "Slope, Curved Inverted" (14 tipos de peça, ex.: 1750, 5174, 11301), separada de "Slope, Curved". O Slope fica com 3 subcategorias: Curved, Curved Inverted e Inverted (agora são 55 subcategorias; 132 categorias e subcategorias no total).
- Quem já tinha as gavetas arrumadas: a nova subcategoria começa na mesma gaveta de "Slope, Curved"; pode mudar-se na gaveta.

## V7.8.2
- Peças em falta: imagem da peça 15% maior. Cada peça mostra só 3 linhas: referência e quantidade; descrição; cor.
- Tocando na peça abrem-se os sets (e minifiguras) onde faz falta, com o ✓ para marcar como encontrada; tocando outra vez fecha. Tocar na imagem continua a mostrá-la em grande.

## V7.8.3
- Peças em falta: por baixo da imagem de cada peça aparece o número da gaveta onde essa peça se arruma (pela categoria do BrickLink e a arrumação do Stock de peças).
- Peças com número de variante do Rebrickable (ex.: 973c01, 3069b) usam a peça base da lista do BrickLink (973, 3069). As peças das minifiguras (cabeças, troncos, pernas) não têm gaveta, porque essas categorias não estão na lista.

## V7.8.4
- O separador "Stock de peças" passa a chamar-se "Armazém" (também nas mensagens: "Tens no Armazém", "Só as que tenho no Armazém").

## V7.8.5
- Armazém: novo botão "Número de gavetas" (de 1 a 500; começa com 100). Aumentar acrescenta gavetas vazias no fim. Reduzir tira as últimas gavetas; se alguma tiver categorias, a app avisa e deixa escolher para que gaveta passam (ou ficam "Sem gaveta" para arrumar depois). As peças registadas no Armazém não se perdem.

## V7.8.6
- OFFspares: novo separador "Set montado". Tira uma foto ao set montado (ou escolhe uma imagem guardada) e o Brickognize sugere até 5 sets parecidos, com imagem e percentagem de certeza. O set pode ter algumas peças em falta.
- Em cada sugestão: "Abrir no OFFsets" (se já tens o set, abre a ficha) ou "Adicionar ao OFFsets" (começa um set novo com o número preenchido e vai buscar os dados à NET). Também há links para o Rebrickable e o BrickLink.
- A foto só diz que set é; para saber se está a 100%, valida as peças no Gestor de peças.

## V7.8.7
- Minifiguras iguais no mesmo set deixam de aparecer como "×2": cada exemplar tem a sua linha, na ficha do set (cada uma com o seu Tem / Incompleta / Falta) e no Gestor de peças (cada uma com a sua secção e as suas peças, contadas à parte).
- Por baixo continua tudo igual (o set guarda quantas faltam e as peças em falta, somadas). As peças continuam com "×" (ex.: ×2 de uma peça).

## V7.8.8
- Número interno dos sets passa a ser livre: aceita letras e números (ex.: A12, U-7, 2024B), até 20 caracteres.
- Não deixa repetir números (a12 e A12 contam como o mesmo).
- A sugestão "Próximo livre" continua a ser o número seguinte aos que só têm algarismos.
- Ordenar por número interno fica na ordem natural: 2, 10, A2, A10. Os números antigos ficam como estavam.

## V7.8.9
- Gestor de peças: o telefone dá uma vibração curta a cada toque no +, no − e no ✓ ao validar as peças.
- Pode desligar-se nas Definições → "Vibração" (vem ligada).
- O telefone é que decide se deixa vibrar: no Android funciona no navegador; no iPhone (iOS 18 ou mais recente) dá um "toque" leve e segue a opção de vibração do sistema.

## V7.9.0
- Gestor de peças: além da vibração, pode tocar um som a cada toque no +, no − e no ✓ (o ✓ tem um som um pouco mais alegre). Dá para ter os dois ao mesmo tempo.
- Definições → "Vibração e som ao contar peças": caixa "Vibrar" e lista "Som" com 6 sons (Clique curto, Beep clássico, Gota, Moeda, Sino, Bolha) ou "Sem som". Os botões +, − e ✓ ao lado deixam ouvir o som escolhido.
- Vem com vibração ligada e o som "Gota". No iPhone e no PC normalmente só se ouve o som (o aparelho não deixa vibrar).

## V7.9.1
- Ficha do set: o botão "Actualizar peças" (ou "Gestor de peças do set") passa para o lado de "Ver instruções (LEGO)".
- As listas de minifiguras e de peças em falta ficam fechadas: abrem para baixo com os botões "Ver faltas minifiguras" e "Ver faltas peças" (e fecham com "Esconder"). Em cada ficha começam sempre fechadas.
- Se a lista de minifiguras ainda não foi carregada, o aviso continua a aparecer logo.

## V7.9.4
(feita a partir da V7.9.1; as V7.9.2 e V7.9.3 do catálogo ficam guardadas no histórico, por aplicar)
- Peças em falta: ao tocar numa peça, além de "Faz falta em" (os sets onde falta), aparece "🧰 Onde ir buscar": os sets usados à venda (não vendidos) onde essa peça foi confirmada no Gestor de peças. Para uma emergência.
- Conta como confirmada a peça marcada com ✓ ou contada até ao fim; se o set só tem parte dessas peças, mostra quantas tem (ex.: "tem 3"). Tocar no set abre a ficha.
- Só aparecem sets que já foram validados peça a peça (os outros a app não sabe se têm a peça).

## V7.9.5
- Peças em falta → "Onde ir buscar": o set usado mais incompleto aparece primeiro, com ⭐ (é o que menos perde ao tirar-lhe a peça). Ordem: mais peças em falta, depois mais minifiguras em falta.
- Cada set mostra também quantas peças e minifiguras lhe faltam (ex.: "faltam 5 peças · falta 1 minifigura").

## V7.9.6
- Peças em falta: o título "Onde ir buscar · usados à venda com esta peça confirmada" passa a "Tenho nestes sets para venda".

## V7.9.7
- Peças em falta: quando a peça não está confirmada em nenhum set para venda, aparece só "Nenhum".

## V7.9.8
- Peças em falta: sai a frase "Sugestão ⭐: o mais incompleto primeiro." O set mais incompleto continua em primeiro lugar e com a ⭐.

## V7.9.9
- Armazém: nova categoria "Decorated" com todas as peças com padrão impresso (decoradas) das categorias aprovadas, seja qual for a categoria mãe (Brick, Tile, Slope…). Vai toda para a gaveta 100.
- A app reconhece a peça decorada pelo número (ex.: 3001pr0001, 3068bpb12, 3069bpx1, 3001p01, 3039pat0001) quando a peça base é de uma categoria aprovada. As decoradas de minifiguras, DUPLO, etc. continuam de fora.
- As peças decoradas não entram na pesquisa do Armazém (são mais de 38 000); a gaveta aparece em Peças em falta e nas fichas das peças.

## V8.0.0
- Armazém: a categoria única "Decorated" da V7.9.9 passa a 35 categorias decoradas separadas, como no BrickLink ("Brick, Decorated", "Tile, Decorated", "Slope, Curved, Decorated"…). Começam todas na gaveta 100; cada uma pode mudar de gaveta à parte.
- Cada peça decorada vai para a decorada da sua categoria mãe (ex.: 3001pr0001 → "Brick, Decorated"; 3068bpr0123 → "Tile, Decorated"). Se a mãe não tem categoria decorada no BrickLink (ex.: Antenna), fica na própria categoria mãe.

## V8.0.1
- Armazém: juntam-se à lista as peças das categorias do BrickLink "Minifigure, Utensil" (339), "Minifigure, Utensil, Decorated" (603) e "Mini Doll, Utensil" (4), tiradas do catálogo de peças do BrickLink (Parts.xml).
- As três ficam na gaveta 99, que passa a chamar-se "Utensílios". Os utensílios aparecem na pesquisa do Armazém e com "Gaveta 99" em Peças em falta.
- Um utensílio impresso que não esteja na lista (ex.: 2343pr0001) vai para "Minifigure, Utensil, Decorated".

## V8.0.2
- Correção: a lista de peças (pecas.json) é sempre a da versão atual (antes o telefone podia usar uma cópia antiga guardada e os utensílios não apareciam).
- Correção: se o Armazém tinha menos de 100 gavetas, as decoradas e os utensílios iam para a última gaveta. Agora o Armazém passa a ter pelo menos 100 gavetas e eles voltam às gavetas 100 e 99.

## V8.0.3
- Armazém: juntam-se as 1 685 peças da categoria do BrickLink "Minifigure, Body Part" (mãos, braços, ganchos, ancas…), na gaveta 98, chamada "Body Parts" (se a gaveta ainda não tinha nome).
- A lista de peças passa a ter também os números alternativos do BrickLink (1 677 peças). Assim, peças que no Rebrickable têm outro número encontram a gaveta certa (ex.: a mão é 983 no BrickLink e 3820 no Rebrickable). Também dá para procurar no Armazém pelo número alternativo.

## V8.0.4
- Armazém: a categoria "Friends" (acessórios Friends: escovas, secadores, laços, espelhos…) passa para a gaveta 97, que se chama "Friends".

## V8.0.5
- Peças em falta: quando uma peça não encontra gaveta (porque o número no Rebrickable é diferente do número no BrickLink), a app pergunta ao Rebrickable qual é o número no BrickLink e usa-o para encontrar a gaveta. A resposta fica guardada no dispositivo (só pergunta uma vez por peça). Precisa da chave do Rebrickable e de internet.

## V8.0.6
- Peças em falta / Armazém: uma peça que não está na lista com aquele número exato encontra a categoria por outra peça da mesma família (o mesmo número base), quando a família está toda numa só categoria. Ex.: o cavalo 93083pr012 (Rebrickable) → família 93083 → "Animal, Land".

## V8.0.7
- Armazém: juntam-se as 316 peças da categoria do BrickLink "Minifigure, Weapon" (espadas, machados, bestas, pistolas…), com os números alternativos, na gaveta 96, chamada "Armas".

## V8.0.8
- Peças em falta: nova ordem "Ordenar por gaveta" (gaveta 1, 2, 3…; as peças sem gaveta ficam no fim). Dentro da mesma gaveta, por referência. A escolha fica guardada.

## V8.0.9
- Correção: as pernas das minifiguras (ex.: 970c00, com ou sem impressão) iam para a gaveta 98 porque eram confundidas com a peça 970 (só as ancas, que é uma Body Part). Agora as famílias de números das pernas e dos troncos (970, 973, 3815… — lista "x" no pecas.json, tirada do catálogo do BrickLink) nunca usam outra peça da família para ganhar gaveta. As peças dessas famílias que estão mesmo na lista (ex.: 970 ancas) continuam na sua gaveta.

## V8.4.0

- Armazém, ficha da peça: cada linha é uma cor e um estado, com quantidade (botões − e +), estado (Novo, Usado, Mau estado), preço de compra e de venda por peça e nota. Tudo opcional. Mostra o total de cada linha e da peça (peças, valor de compra e de venda; 999 = "muitas", fora das contas). Formato: `stock.p[id].c = [{cor, q, e:'novo'|'usado'|'mau', pc, pv, nota}]` (os campos novos só aparecem quando preenchidos; os dados antigos continuam a funcionar).
- OFFparts: "＋ Guardar no Armazém" abre uma janela com a cor reconhecida, quantidade 1, estado (lembra o último), preços e nota. Se já existe a mesma cor e estado, a quantidade soma-se.
- Armazém: novo botão "📦 Set desmontado". Escolhe-se um set (não vendido), o estado das peças e se entram as peças extra; as peças do inventário do Rebrickable entram no Armazém sem as que faltam ao set (as minifiguras não entram). Os números do Rebrickable passam para os do BrickLink (lista do Armazém e números alternativos). Tem "Desfazer".
- Gerador de dados de exemplo e teste geral com linhas de stock com estado, preços e nota, e com o "Set desmontado".

## V8.3.3

- OFFspares: o separador "Que set é?" passa a chamar-se "De que set são?".

## V8.3.2

- O separador "Set montado" (identificar um set montado pela foto) passou do OFFspares para o OFFparts. O OFFparts tem agora dois separadores no topo: "Peça" e "Set montado". O OFFspares fica com "Que set é?" e "Peças extra de um set".

## V8.3.1

- Na lista "Faz falta em" (separador Peças em falta e OFFparts), as etiquetas dos sets vêm preenchidas com uma cor suave e translúcida: verde = set para venda, vermelho = coleção. Por baixo há a legenda "verde = para venda · vermelho = coleção".

## V8.3.0

- Novo **OFFparts** (botão no topo, ao lado do OFFspares; página `parts.html`): identifica peças pela foto com o Brickognize, como no OFFspares, mas só a peça. Mostra a referência BrickLink, o nome, a cor (até 3 hipóteses, com a certeza) e a gaveta do Armazém, com as mesmas regras do Armazém (`offsets.stock` + `pecas.json`, decoradas, sem gaveta para pernas/torsos).
- Se já tens a peça: "Está nesta gaveta" e as cores registadas. Se não: em que gaveta se guardaria.
- "Faz falta em": procura a peça na mesma lista do separador Peças em falta (sets, minifiguras dos sets, minifiguras soltas e minifiguras em falta inteiras) e mostra o set com o número interno e quantas faltam. Primeiro os da cor escolhida; os das outras cores ficam numa parte que se abre. Números diferentes no Rebrickable e no BrickLink usam o `offsets.blmap`.
- "＋ Guardar no Armazém" regista a peça no stock na cor escolhida (soma 1 se a cor já lá está).
- Também dá para escrever o número da peça, e há a opção "Várias peças na mesma foto" (separa as peças como o OFFspares).
- No telemóvel, os 5 botões do topo ficam em duas filas (3 + 2).

## V8.2.2

- OFFcolours: a linha "Português: …" de cada cor passa a mostrar o nome da cor no idioma escolhido. Em inglês aparece "English: …" (nome do dia a dia, por exemplo Tan → Beige, Flat Silver → Matte silver) e em dinamarquês "Dansk: …" (por exemplo Light Bluish Gray → Lyseblågrå). A ordenação "Nome em português" e a procura usam esse nome.

## V8.2.1

- Novo botão "Instruções" no topo, entre "▶ Montra" e a roda dentada. Abre a página `instrucoes.html` com o manual da app, no idioma escolhido (português, inglês ou dinamarquês), com atalhos para cada parte e um botão ↑ para voltar ao início. Funciona sem internet.
- No telemóvel, os quatro botões do topo ficam numa linha, a toda a largura.
- O manual escreve-se em `instrucoes/pt.md`, `en.md` e `da.md`; depois de mudar, correr `python3 instrucoes/gerar.py` para refazer a página.

## V8.2.0

- Idiomas: nas Definições há agora "Idioma", com três botões com bandeira: Português, English e Dansk. Ao escolher, a app recarrega já no idioma escolhido.
- Toda a app é traduzida (OFFsets, OFFspares, OFFcolours, catálogo e lista de peças). Os nomes vindos do Rebrickable/BrickLink (sets, peças, cores, categorias) e os nomes portugueses das cores no OFFcolours ficam como estão.
- O catálogo para clientes abre no idioma do telefone de quem o recebe (português, dinamarquês ou, nos outros casos, inglês). A mensagem "Tenho interesse" do WhatsApp também vai nesse idioma.
- Como funciona: `idiomas.js` troca os textos que aparecem no ecrã pelos do dicionário `idiomas-dic.js` (chave = texto em português, números como `{n}`). Para textos novos, juntar a frase ao dicionário. `LG=en node testes/idiomas-recolha.js` e `node testes/idiomas-falta.js en fin` listam o que ficou em português.

## V8.1.8

- Gestor de peças: depois de escrever na procura, com o teclado aberto, o primeiro toque na lista só fecha o teclado (antes o ecrã mexia-se e o toque ia parar a outra peça). A tecla "procurar"/"ok" do teclado também o fecha. Ao tocar em +, − ou ✓ a linha da peça já não muda de altura.

## V8.1.7

- Minifiguras: nova ordenação "Tema". As minifiguras ficam agrupadas por tema, com o nome do tema e quantas são; as que não têm tema ficam no fim. Imagem e etiqueta "em falta"/"incompleta" sempre alinhadas em todos os cartões.

## V8.1.6

- Minifiguras: o cartão já não mostra os sets onde a minifigura aparece (vê-se na ficha, em "Em que sets aparece"). No fundo do cartão aparecem os valores: Pago (se houver), Valor venda e, se vendida, Vendida por.

## V8.1.5

- Minifiguras: o nome ocupa no máximo 2 linhas e depois acaba em "…". A etiqueta "em falta" ou "incompleta" passa para baixo da imagem.

## V8.1.4

- Minifiguras: o aviso "em falta" (ou "incompleta") fica sempre dentro do cartão, numa etiqueta vermelha pequena ao lado do nome.

## V8.1.3

- Armazém: quando a gaveta tem nome, o cartão mostra só o nome (as categorias vêem-se ao abrir a gaveta). Os cartões ficam todos pequenos e do mesmo tamanho; textos compridos acabam em "…".

## V8.1.2

- Peças em falta: em "Tenho nestes sets para venda" já não aparece o próprio set onde a peça faz falta.

## V8.1.1

- Peças em falta: os quadros fechados ficam todos do mesmo tamanho. As descrições compridas mostram só 2 linhas e acabam em "…". Ao tocar na peça, o quadro abre e mostra o texto todo.

## V8.1.0
- Vale sempre a classificação do BrickLink: quando o Rebrickable diz que a peça tem no BrickLink o mesmo número (ex.: 15082, que no BrickLink é "Minifigure, Body Wear"), a app não procura a categoria noutro número. Se essa categoria não está na app, a peça fica sem gaveta.

## V8.4.1
- Armazém, dentro de uma gaveta: as categorias começam fechadas; o botão "Categorias (N) ▸" abre e fecha a lista.
- Armazém, ficha da peça: a cor escolhe-se numa janela própria com pesquisa e amostras de cor (cores do Rebrickable, as mais usadas do BrickLink e as que já estão no stock). Também se pode escrever uma cor que não esteja na lista. Ao juntar uma cor nova a janela abre logo.
- OFFparts, "Guardar no Armazém": a cor passa a ser uma lista normal (cores reconhecidas na foto primeiro, depois todas).

## V8.4.2
- Ao eliminar um set aparece, durante 10 segundos, o aviso "Set apagado." com o botão «↩ Anular o "Eliminar"»: o set volta ao mesmo sítio, com as fichas das minifiguras (e as minifiguras que tinham passado a soltas desaparecem outra vez). Os totais do topo acertam-se.
- As perguntas ao eliminar um set passam a aparecer todas traduzidas em inglês e dinamarquês.

## V8.4.3
- OFFspares, "De que set são?": as peças pretas eram postas de parte na procura, porque o preto tem o código de cor 0 no Rebrickable. Agora contam como as outras. (Na coleção, nos totais, nas peças em falta e no Armazém o preto já contava bem.)
- O botão depois de eliminar um set passa a dizer «↩ Anular o "Eliminar"».

## V8.4.4
- Armazém, "📦 Set desmontado": deixa de haver a lista pendente com todos os sets. Escreve-se o número do set (ex.: 10497, ou 10497-2 para uma versão). Se houver mais do que um exemplar teu (não vendido), aparecem todos, com o número interno, o destino e o estado, e escolhe-se qual. Se só houver um, fica logo escolhido. Se não houver nenhum, a app avisa.

## V8.4.5
- Armazém, "📦 Set desmontado": ao juntar as peças, o set deixa de existir — sai da lista (os totais do topo acertam-se) e as minifiguras que tinha passam a soltas, com preço, estrelas e localização (as que faltavam ao set não aparecem). Vale para todos os sets não vendidos (coleção e para venda). "↩ Desfazer" põe tudo como estava: o set volta ao mesmo sítio, com as minifiguras dentro, e as peças saem do Armazém.
- A parte que tira um set da lista passou a ser a mesma no "Eliminar" e no "Set desmontado" (função `removeSet`).

## V8.4.6
- Armazém: o botão "📦 Set desmontado" passa a chamar-se "📦 Desmontar set" e deixa de ter o destaque amarelo.

## V8.4.7
- Android deixava de sugerir palavras-passe nas caixas de texto (procura, fichas…): a página tinha campos de palavra-passe escondidos e o telemóvel achava que era um login. A chave da API passa a ser um campo de texto normal com os caracteres escondidos; a palavra-passe do Rebrickable só é campo de palavra-passe enquanto a janela "Importar coleção" está aberta. Todas as caixas de texto têm `autocomplete="off"`.

## V8.4.8
- Armazém: na ficha da peça, o botão "+ Juntar cor ou estado" passa a chamar-se "+ Adicionar stock".

## V8.4.9
- Armazém: na ficha da peça, o botão "🗑 Tirar" de cada linha passa a chamar-se "🗑 Apagar" e pede sempre confirmação antes de apagar.

## V8.5.0
- Armazém: "muitas" deixa de ser a quantidade 999 e passa a ser uma caixa **Muitas** ao lado da quantidade. Com a caixa marcada, essa cor/estado continua no stock (e a peça é sugerida quando faz falta num set), mas não entra nos totais de peças nem nos valores. As linhas antigas com 999 passam sozinhas a "Muitas".

## V8.5.1
- Armazém: a janela da gaveta e a ficha da peça passam a ter os botões **Sair** e **Gravar** no fundo (sempre à vista). Nada fica guardado até tocar em Gravar; Sair, o ✕, Esc ou tocar fora da janela fecham sem gravar e, se houve alterações, a app pergunta primeiro "Sair sem gravar?".

## V8.5.2
- Armazém: a janela da gaveta e a ficha da peça deixam de ter o ✕ no cimo (fazia o mesmo que "Sair").

## V8.5.3
- Armazém: cartões das peças mais simples. A descrição tem no máximo 2 linhas (o resto fica em "…"), o "✓ Tenho" aparece em cima só se houver stock dessa peça, e saem o botão "Detalhes"/"Tenho" e a lista de cores. Tudo isso está na ficha da peça (tocar no cartão).

## V8.5.4
- Armazém: além das gavetas, podem criar-se outros tipos de arrumação (caixas, prateleiras, sacos…). O botão "Número de gavetas" passa a "Gavetas, caixas…": cada linha é um tipo (nome no singular + quantas), com − e +, 🗑 para apagar e "+ Juntar outro tipo". Cada tipo tem a sua numeração (Caixa 1, Caixa 2…) e funciona como uma gaveta (nome, categorias, peças), também no OFFparts. Ao diminuir ou apagar um tipo, as categorias e os nomes das outras acompanham; se as que saem tiverem categorias, escolhe-se para onde passam. Janela com Sair / Gravar. Os nomes escritos pelo dono não são traduzidos.

## V8.5.5
- Armazém: os cartões das peças ficam todos da mesma altura e alinhados. Cada parte tem sempre o mesmo espaço: número (1 linha), descrição (2 linhas), categoria (1 linha) e gaveta (1 linha; um nome comprido acaba em "…").

## V8.5.6
- Armazém: no balão da gaveta, o nome dado à gaveta passa para uma segunda linha, por baixo de "📦 Gaveta 12", e nunca fica mais largo do que essa linha (um nome comprido acaba em "…"). Os cartões continuam todos da mesma altura.

## V8.5.7
- OFFspares: na lista "Sets com estas peças", tocar num set (fora dos botões Rebrickable/BrickLink/Brickset) mostra a imagem do set em grande, com o número e o nome. Tocar em qualquer sítio fecha.

## V8.5.8
- Fundo de todas as páginas: nova linha em letra pequena, entre a versão e o logótipo OFFbricks: "© 2026 Brickognize" e "LEGO is a trademark of the LEGO Group, which does not sponsor, authorize, or endorse this web site" (não é traduzida). Também no catálogo partilhado, nas Instruções e na lista de peças.

## V8.5.9
- Fundo das páginas: "© 2026 OFFbricks" por baixo da versão, em letra pequena (OFFsets, OFFspares, OFFparts, OFFcolours).

## V8.6.0
- Fundo das páginas: sai a linha "© 2026 Brickognize"; fica só "LEGO is a trademark of the LEGO Group…".

## V8.6.1
- Ficha de um set novo: não deixa guardar sem o **Nome** do set (aparece um aviso por baixo do campo). Os sets antigos sem nome continuam a poder ser editados.

## V8.6.2
- Armazém: as peças das minifiguras que estavam de fora passam a ter gaveta (lista do BrickLink, mais 26 233 tipos de peça):
  90 Minifigure, Head (com Head, Modified), 91 Minifigure, Torso (com Torso Assembly e Torso Assembly, Decor.),
  92 Minifigure, Legs (com Legs, Decorated / Modified / Modified, Decorated), 93 Minifigure, Headgear (com Headgear Accessory e Hair),
  94 Minifigure, Shield, 95 Minifigure, Body Wear. As gavetas ficam com o nome da categoria principal, como no BrickLink.
- As gavetas a que a app tinha dado nome em português passam ao nome do BrickLink: Armas -> Minifigure, Weapon; Utensílios -> Minifigure, Utensil.
- Só ocupa essas gavetas para as categorias novas e só dá nome à gaveta se ela ainda não tiver um. O OFFparts mostra as mesmas gavetas.
- Variantes de troncos e pernas que não estão na lista (ex.: números do Rebrickable) vão para a gaveta dos troncos ou das pernas.

## V8.6.3
- OFFparts, "# Escrever número": a peça aparece com uma lista para escolher a cor (primeiro as cores em que faz falta nos teus sets, depois as que já tens no Armazém, depois todas). Só depois de escolher a cor é que a app diz se a peça faz falta em algum set.

## V8.6.4
- Definições: nova secção "Preços do BrickLink" com os 4 códigos da API do BrickLink (Consumer Key, Consumer Secret, Token Value, Token Secret) e "Guardar e testar". Ficam só no dispositivo (não vão nas cópias de segurança).
- A app assina cada pedido ao BrickLink e manda-o pelo mesmo intermediário da Cloudflare do Brickset. Como preparar: ver "Preços do BrickLink (pelo mesmo intermediário)", no início deste ficheiro.

## V8.6.5
- Preços do BrickLink: quando o teste falha, aparece também por baixo a resposta exata do BrickLink (ex.: TOKEN_IP_MISMATCHED), para se perceber o problema.

## V8.6.6
- Preços do BrickLink: caixa "Mostrar os códigos" para ver o que foi escrito; ao gravar, a app tira espaços, passa a maiúsculas e troca O por 0; se o teste falhar, avisa qual dos 4 códigos não tem 32 caracteres (0–9 e A–F).

## V8.6.7
- Botões de preço do BrickLink (só aparecem com os 4 códigos nas Definições):
  - Armazém, ficha da peça: "€ BrickLink" em cada linha preenche a venda por peça (cor e estado da linha; Novo = novo, o resto = usado).
  - Ficha do set e da minifigura: "€ Preço BrickLink" preenche o Valor atual (e a data, no set). A minifigura precisa da Ref. BrickLink.
  - OFFparts: depois de escolher a cor, "€ Preço BrickLink" mostra o preço da peça nova e usada.
- Preço = média ponderada das vendas dos últimos 6 meses, em euros; sem vendas, a média do que está à venda agora. As cores do BrickLink ficam guardadas 30 dias.
- A assinatura e os pedidos ao BrickLink passam para o ficheiro `bricklink.js` (usado pelo OFFsets e pelo OFFparts).

## V8.6.8
- O botão passa a chamar-se "€ BrickLink" em todo o lado (peça do Armazém, set, minifigura, OFFparts) e abre uma pequena tabela com o que está **à venda agora** no BrickLink, em novo e em usado: quantidade (e lotes), mínimo, máximo, média, média por quantidade e **preço sugerido**.
- Preço sugerido = ((média + média por quantidade) / 2 + máximo) / 2.
- "Usar" põe o sugerido na venda por peça (Armazém) ou no Valor atual (set e minifigura; só com a ficha em edição). No OFFparts a tabela é só para consulta. Segundo toque no botão fecha a tabela.

## V8.6.9
- O botão "€ BrickLink" do set e da minifigura só aparece com a ficha em edição (depois de tocar em Editar). Na ficha de uma peça do Armazém continua em cada linha.
- No OFFparts o botão passou do cartão da peça para dentro da janela "Guardar no Armazém"; "Usar" preenche a venda por peça.
- A tabela tem 4 colunas: à venda agora (novo, usado) e vendidos nos últimos 6 meses (novo, usado), cada uma com preço sugerido e "Usar".

## V8.7.0
- Na tabela do BrickLink cada valor tem uma letra pequenina, de A a T (da esquerda para a direita, de cima para baixo): quantidade A–D, mínimo E–H, máximo I–L, média M–P, média por quantidade Q–T.
- O preço sugerido sai de uma fórmula que se muda no fundo da tabela (ex.: `2×S`, `A+D`, `(D+C)/2×G`; números, + − × / e parênteses; `2S` = 2×S). Resultado na hora; fica guardada no dispositivo e vai na cópia de segurança (`cfg.blForm`). "Repor" volta a `((N+R)/2+J)/2` (o sugerido de antes, usado à venda).
- Um só "Usar" por tabela, com o resultado da fórmula. Se a fórmula precisa de um valor que não existe (—), diz qual falta.

## V8.7.1
- Na fórmula do preço sugerido, um valor a zero conta como em falta (como o "—"): não se usa nada.
- A fórmula do preço sugerido passou para as Definições → Preços do BrickLink (caixa da fórmula, lista das letras A–T, Repor). Na tabela do botão € BrickLink só se vê a fórmula e o resultado.
- Definições → Preços do BrickLink → **Atualizar preços** (no mesmo sítio): atualiza de uma vez o Valor atual dos sets (coleção e para venda) e das minifiguras com ficha, e a venda por peça do Armazém, com a fórmula. Opção "Só os que ainda não têm preço". Mostra a estimativa de pedidos (limite do BrickLink: 5000 por dia); só pede as colunas que a fórmula usa e não repete o mesmo item; 3 pedidos de cada vez; botão Parar.
- **Preços a rever** (botão ao lado de Atualizar preços, abre uma janela; `offsets.blrev`, vai na cópia de segurança como `blRev`): os que não deram preço, com o motivo (falta um valor, não existe no BrickLink, cor desconhecida, sem cor). As minifiguras sem Ref. BrickLink ficam de fora da lista: só se mostra quantas são (na estimativa e no fim). Também entram ao tocar em € BrickLink num item cuja fórmula não dá resultado. Cada linha sai sozinha quando o preço do item muda; "Abrir" abre a ficha; ✕ tira da lista.

## V8.7.2
- "Atualizar preços" só mexe no Valor atual dos sets **para venda**; os sets da coleção ficam como estão (e saem da lista de preços a rever).

## V8.7.3
- Referência BrickLink das minifiguras: o Rebrickable não a dá, por isso a app pergunta ao BrickLink as minifiguras de um set onde a figura aparece (`/items/SET/{no}/subsets`) e junta-as às do Rebrickable pelo nome (palavras em comum; se só houver uma de cada lado, é essa). O set é o da própria minifigura ou, nas soltas, até 3 sets onde aparece (Rebrickable). Guarda em `offsets.figbl` (encontradas para sempre, não encontradas 30 dias) e na ficha (`bl`, `blAuto:1`).
- Acontece ao gravar a ficha (em segundo plano, com aviso), ao tocar em € BrickLink sem referência e no "Atualizar preços" (que diz quantas encontrou e quantas ficam de fora).

## V8.7.4
- Ficha da minifigura (em edição): botão **Escolher Ref. BrickLink**. Mostra as minifiguras do set de onde ela veio segundo o BrickLink (`/items/SET/{no}/subsets`; nas soltas, os sets onde aparece no Rebrickable), com foto, nome e código, as de nome mais parecido primeiro. Pode-se escrever outro nº de set. Tocar na foto mostra-a em grande; "Escolher" preenche a Ref. BrickLink (grava-se com a ficha).
- Esc fecha primeiro a imagem grande (antes fechava também a janela por baixo).

## V8.7.5
- Ref. BrickLink das minifiguras: primeiro o Brick Owl (pelo intermediário, `method=bofig`), depois o set no BrickLink, depois à mão. No "Atualizar preços" pergunta-se ao Brick Owl por todas de uma vez. No "Escolher Ref. BrickLink" aparecem primeiro as do Brick Owl (quando há mais de uma, p. ex. sh0995 e sh0995a).
- Definições → Preços do BrickLink → Brick Owl: botão "Testar o Brick Owl" e menção com ligação. Se o worker ainda não foi atualizado, a app avisa e continua como antes.
- Preparação na Cloudflare: ver "Brick Owl" no início deste ficheiro (código novo do worker + segredo BRICKOWL_KEY).

## V8.7.6
- Ficha da minifigura: Ref. Rebrickable, Ref. BrickLink e **Ref. BrickOwl** (o BOID do Brick Owl) na mesma linha, mais apertadas. O BOID guarda-se na ficha (`boid`) e é preenchido sozinho quando o Brick Owl o conhece (ao gravar, no € BrickLink, no Escolher Ref. BrickLink e no Atualizar preços).
- Worker: `method=bofig` devolve também `boids` (BOID de cada fig-…). É preciso colar outra vez o `brickset-worker.js` na Cloudflare.

## V8.7.7
- Segunda tabela **Brick Owl** por baixo da do BrickLink (peça do Armazém, set, minifigura e OFFparts): à venda agora (quantidade, lotes, mínimo, máximo, média, média por quantidade) e vendidos nos últimos 6 meses (sem quantidade, o Brick Owl não a dá), em novo e usado; euros pelo câmbio do BCE; ligação "Ver no Brick Owl" (pedida pelas regras deles). Só consulta. Na minifigura, usa a Ref. BrickOwl da ficha e preenche-a se estiver vazia.
- Worker: novo `method=boprice`. É preciso colar outra vez o `brickset-worker.js` na Cloudflare.

## V8.7.8
- O preço posto é sempre o do BrickLink (fórmula), mas antes compara-se com a mesma fórmula aplicada aos valores do Brick Owl (`method=boprice`). Diferença em % do preço do BrickLink; limite nas Definições → Preços do BrickLink → "Diferença máxima para o Brick Owl (%)" (`offsets.bldiff`, 30 de início, 0 = não comparar; vai na cópia em `cfg.blDiff`).
- Acima do limite: não se põe o preço e o artigo vai para **Preços a confirmar** (`offsets.blconf`, vai na cópia como `blConf`), com BrickLink, Brick Owl e a diferença; "Usar BrickLink", "Usar Brick Owl", "Abrir", ✕. Sai sozinho quando o preço muda. Lista diferente dos "Preços a rever" (sem preço).
- Vale no "Atualizar preços" e nos botões Usar do set, minifigura e peça do Armazém (aviso com "Usar mesmo assim"). No OFFparts não se compara (só se vêem as duas tabelas).
- Sem Brick Owl (artigo que não existe lá, worker antigo, sem chave) ou com fórmula que usa a quantidade vendida (que o Brick Owl não dá): usa-se o BrickLink sem comparar.

## V8.7.9
- Caixas de texto das fichas ao contrário de antes: a ver (bloqueada) = linha contínua; a editar = tracejado. Vale para a ficha do set, da minifigura e da peça do Armazém (esta é sempre de edição, por isso fica sempre tracejada).

## V8.8.0
- Armazém → gaveta → tocar numa peça: a ficha da peça abria **por trás** da janela da gaveta (vinha antes no HTML), por isso parecia que não fazia nada e era preciso tocar em Sair duas vezes. Agora a última janela aberta fica sempre à frente (`show()` dá-lhe um z-index acima das outras). O Esc e o botão "voltar" do telemóvel fecham a janela da frente.

## V8.8.1
- Título da app (no topo e no separador do navegador): **OFFbricks** em vez de OFFsets. O nome no ecrã inicial do telemóvel (manifest) e as outras referências a "OFFsets" ficam como estavam.

## V8.8.2
- Ficha da minifigura → "Em que sets aparece": tocar na imagem de um set mostra-a em grande (tocar outra vez fecha).
- Nome **OFFbricks** em todo o lado: títulos de todas as páginas, botão "← OFFbricks", mensagens ("Definições do OFFbricks"…), manual (pt/en/da), nome no ecrã inicial (manifest e apple-mobile-web-app-title), cópia de segurança (`app:'OFFbricks'`, ficheiro `offbricks-AAAA-MM-DD.json` e `.csv`). As cópias antigas (`app:'OFFsets'`) continuam a importar-se (a importação não olha para esse campo). As chaves internas (`offsets.*` no localStorage, cache `offsets-…` do service worker) ficam iguais, para não perder dados.

## V8.8.3
- O número do set deixa de levar "-1" automático: guarda-se como foi escrito (`numClean`: só tira espaços). Pode ter -1, -2 ou outro sufixo à escolha. `normNum()` (que junta "-1" quando não há sufixo) fica só para comparar ("75192" = "75192-1") e para os pedidos ao Rebrickable, BrickLink, Brick Owl e Brickset, que precisam do sufixo (o Brick Owl, p. ex., não encontra "7635", só "7635-1").
- Migração (uma vez, `offsets.mig883`): tira o "-1" final dos sets guardados (-2, -3… ficam). Cópias de segurança anteriores à V8.8.3 também perdem o "-1" ao importar; as novas ficam como estão. Importação de coleção do Rebrickable e "abrir no OFFbricks" a partir do OFFspares/OFFparts também sem "-1".
- O número dos teus sets aparece em todo o lado tal como está guardado. Procurar na NET já não reescreve a caixa do número.

## V8.8.4
- Número sem sufixo que não existe com "-1": experimenta -2, -3 e -4 (`numTry`) no Procurar na NET (Rebrickable e, sem Rebrickable, Brickset), nas peças do set e nos preços do BrickLink (botão e "Atualizar preços"). Avisa "Encontrei-o como …-2" e guarda a variante (`offsets.numvar`, p. ex. {"1234":"1234-2"}); `normNum()` passa a usá-la, por isso os pedidos seguintes (Brick Owl, Brickset gradual…) vão logo ao sufixo certo. Número com sufixo escrito à mão: só esse. A atualização gradual do Brickset não experimenta variantes (para não gastar as 100 pesquisas por dia).
