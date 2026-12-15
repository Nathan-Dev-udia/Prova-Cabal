# Caso 01: A Última Visita da Casa 14 (2010)

> **Contém a solução.** Os dados jogáveis ficam em `src/data/case_01.json`.

**Premissa:** Roberto Nogueira (58), dono de uma distribuidora, é encontrado morto no escritório de casa na terça-feira, 19/10/2010. Janela dos fundos quebrada, cofre aberto, celular sumido: a guarnição registra latrocínio. O corpo ainda está no local.

**Ideia central:** o horário de verão de 2010 começou no domingo, 17/10. A central de alarme não muda de hora sozinha e ficou **1 hora atrasada**. Quem lê os registros ao pé da letra prende a pessoa errada.

**Foco:** dedução, não caça a objetos. São 10 pontos de exame em lugares óbvios e 1 detalhe opcional (a lixeira de serviço). A dificuldade está em cruzar o que as fontes dizem.

---

## 1. A armadilha

| | Alarme ao pé da letra | Com a correção de 1 hora |
| :--- | :--- | :--- |
| Vidro quebrado | 21h17 | **22h17** |
| Carlos (sedã na porta das 20h45 às 21h20) | Estava na casa | Já tinha ido embora; às 21h58 passa no pedágio do km 46 |
| Renata (conta da cantina paga às 21h43) | Álibi perfeito | Sem álibi; o carro vermelho parou na esquina às 22h00 |
| Lucas (recado da lan house às 22h16) | Sem álibi | Álibi confirmado |

### Como descobrir o atraso (qualquer um dos caminhos basta)
* Lucas diz que chegou às 19h e saiu às 19h30; a vizinha confirma. O alarme marca 18:05 e 18:31.
* Sônia chegou às 7h30. O alarme marca 06:31.
* O relógio no visor do painel está uma hora atrás do telefone do detetive.
* O legista estima a morte entre 21h30 e 23h30. Um vidro quebrado às 21h17 seria antes do crime.
* Roberto ainda mandou um e-mail às 21h28.
* O e-mail da empresa de alarme cita o horário de verão e o ajuste presencial marcado para quarta.

---

## 2. O que aconteceu (horário oficial)

| Hora | Fato | Fonte |
| :--- | :--- | :--- |
| 17:40 | Roberto acusa Carlos por e-mail e o chama para as 20h45 | PC |
| 19:05–19:31 | Lucas pede dinheiro, discute e sai | Vizinha, alarme |
| 20:45–21:20 | Carlos se defende e vai embora | Vizinha, alarme |
| 21:28 | Roberto confere as datas e pede desculpas a Carlos | PC |
| 21:34 | Roberto liga para 9812-4410 (Renata) | Telefone fixo |
| 21:43 | Renata paga a conta da cantina | Cupom |
| 21:58 | Carlos passa no pedágio do km 46 | INFOPOL |
| 22:00–22:02 | Renata para na esquina e entra | Vizinha, alarme |
| 22:16 | Lucas deixa recado de uma lan house | Telefone fixo |
| 22:17 | Renata quebra a janela por dentro e se corta | Alarme, perícia |
| 22:24 | Renata sai pela frente | Alarme |
| 07:31 (ter) | Sônia entra com a chave nº 2 | Alarme |
| 07:48 (ter) | Sônia liga para a polícia | B.O. |

---

## 3. Os envolvidos

* **Renata Moura (contadora, 41) — culpada.** Usava a senha de Carlos para aprovar notas da Alvorada Embalagens, aberta no nome da mãe. Mente ao dizer que não falou com Roberto e que foi direto para casa.
* **Carlos Vasconcelos (sócio, 54) — pista falsa forte.** Mente sobre a visita por medo. Estava em Recife nas datas das três notas, aprovadas no terminal da firma.
* **Lucas Nogueira (sobrinho, 26) — pista falsa.** Tem dívida e discutiu com o tio. O recado das 22h16 o descarta.
* **Sônia Prado (governanta, 49) — segredo paralelo.** Levou 17 minutos para ligar para a polícia: procurou e rasgou o vale de R$ 500. A explicação está na lixeira de serviço.
* **Helena Duarte (vizinha, 67) — testemunha.** Anota o movimento da rua e ouviu o vidro depois das dez.

---

## 4. As ligações que levam a Renata

1. **Carro:** anotação da vizinha → `JVM-8160` no INFOPOL → Alvorada Embalagens, sócia Marlene Moura → fichas da gaveta: Marlene é a mãe de Renata.
2. **Dinheiro:** planilha → notas da Alvorada com o login de Carlos → e-mail de Recife: ele não estava na firma → a mesma Alvorada do carro.
3. **Telefone:** número discado às 21:34 → fichas da gaveta → Renata, que negou ter falado com ele.
4. **Sangue:** caco da janela AB negativo → fichas da gaveta → Renata.

**Arma:** o legista descreve quina de 7 cm e liga de cobre; a estatueta de bronze tem base de 7 cm, está limpa numa estante empoeirada e tem sangue A positivo no feltro.

**Encenação:** cacos no quintal, R$ 4 mil deixados no cofre, relógio de ouro e carteira ainda com a vítima. Só sumiram a pasta das notas e o celular.

---

## 5. E-mails que chegam durante o caso

| E-mail | Chega depois de |
| :--- | :--- |
| B.O., depoimentos e cupom da cantina | Início |
| Exame do legista (IML) | Examinar o corpo |
| Tipagem sanguínea | Examinar a janela e a estatueta |
| Retificação de Carlos | Consultar a placa `DKR-4729` |

---

## 6. As ferramentas

* **Linha do Tempo (Quadro `[Q]`):** os registros das provas entram com o horário da fonte, inclusive o do alarme. O jogo não avisa que há algo errado; corrigir é trabalho do jogador.
* **Quadro:** cards de pistas e envolvidos abrem o conteúdo completo, para comparar sem voltar à casa.
* **Telefone `[N]`:** e-mails, laudos e consulta de placas no INFOPOL.
* **PC da vítima:** o post-it diz "O ano em que abrimos a firma"; a placa do escritório marca 15 anos em 2004. PIN `1989`.

---

## 7. O pedido de mandado (0 a 10)

As opções que são provas só aparecem depois de coletadas.

| Campo | Resposta | Pontos |
| :--- | :--- | :--- |
| Suspeito **(obrigatório)** | Renata Moura | 2 |
| Natureza **(obrigatório)** | Homicídio com cena forjada | 1 |
| Horário oficial da janela **(obrigatório)** | 22h17 | 2 |
| Prova de presença **(obrigatório)** | Hatch `JVM-8160` ou sangue AB negativo | 1 |
| Arma | Estatueta de bronze | 1 |
| Motivação | Esconder o desvio da Alvorada | 1 |
| Encenação | Cacos, dinheiro no cofre ou pertences no corpo | 1 |
| Descarte de outro suspeito | Pedágio às 21:58 ou recado às 22:16 | 1 |

Com o mandado aprovado, o formulário mostra o desfecho do caso.

---

## 8. Ato 2 (futuro)

Com o mandado em mãos, o jogador vai até a distribuidora prender Renata. Ela tenta fugir no hatch vermelho. O curativo na mão direita confirma o corte na janela.
