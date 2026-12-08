# OFFsets – notas para o Claude

- O dono da app não é programador: falar sempre em português simples, sem termos técnicos.
- Trabalhar no ramo de desenvolvimento e só passar para `main` (a app que ele usa) quando ele confirmar.

## Testar SEMPRE com a coleção de exemplo grande
Antes de dizer que uma versão está pronta, correr o teste geral com dados parecidos com os dele
(centenas de sets, minifiguras com ficha própria, vendidas, soltas, peças em falta, stock, formatos antigos):

```
python3 -m http.server 8765 --bind 127.0.0.1   # na pasta do projecto, em segundo plano
node testes/teste-app.js                        # tem de acabar com "Sem erros."
```

- `testes/dados-exemplo.json` é uma cópia de segurança falsa (420 sets, ~460 fichas de minifiguras).
  Volta a gerar-se com `node testes/gerar-dados.js`. Se aparecerem novos tipos de dados na app, juntá-los ao gerador.
- Os testes pequenos de uma funcionalidade nova não chegam: na V7.7.0 a app parava ao abrir só com dados reais.

## Idiomas (desde a V8.2.0)
- A app tem português, inglês e dinamarquês. O código continua em português; `idiomas.js` traduz o ecrã com o dicionário `idiomas-dic.js`.
- Sempre que se acrescentam ou mudam textos, juntar as frases (inglês e dinamarquês) ao `idiomas-dic.js`.
- Para ver o que ficou por traduzir: `LG=en node testes/idiomas-recolha.js` e `node testes/idiomas-falta.js en fin` (o mesmo com `da`).
- O teste geral também corre noutro idioma: `APP_LANG=en node testes/teste-app.js`.
