# IN-HAUS | Report WhatsApp

Registre os indicadores de cada centro de resultado (CR) e prepare uma única mensagem de fechamento de turno para o WhatsApp.

| Referência | Identificação |
| --- | --- |
| **Produção** | [reportwhatsapp.vercel.app](https://reportwhatsapp.vercel.app/) |
| Administração | [Acessar o painel](https://reportwhatsapp.vercel.app/admin.html) |
| GitHub | [pablo1hsantos/inhaus-report-whatsapp](https://github.com/pablo1hsantos/inhaus-report-whatsapp) |
| Projeto na Vercel | `inhaus-report-whatsapp` |

## Como fechar o turno

1. Confira a data e selecione o turno e o supervisor. O formulário mostra os CRs vinculados ao supervisor escolhido.
2. Preencha os indicadores de cada CR. Use **0** para registrar uma quantidade zero e deixe em branco o que não foi informado. A barra indica quantos CRs têm dados. Selecione o título de um CR para abrir ou recolher os campos.
3. Registre os desvios e as pendências. Se escolher um status em **Fechamento geral**, ele aparecerá uma vez no início da mensagem. Para removê-lo, toque novamente na mesma opção.
4. Confira **Mensagem pronta**. No celular, use **Prévia** para ler a mensagem e **Editar** para voltar ao preenchimento. Selecione **Copiar mensagem** ou **Enviar pelo WhatsApp**. Escolha o grupo e confirme o envio no WhatsApp.

A mensagem inclui apenas os CRs com dados. A leitura de cada indicador é **realizado de programado**. Por exemplo, **Veículos 12 de 25 · 48%**. O percentual só aparece se os dois valores forem informados e a programação for maior que zero. Em unidades decimais, use vírgula ou ponto decimal, sem separador de milhares. A mensagem usa vírgula e preserva as casas informadas.

## Regras de preenchimento

| Indicador | Como preencher |
| --- | --- |
| Quadro de pessoal | A variação é o quadro ativo menos o planejado. Na regra geral, se o saldo for negativo, informe ao menos uma ausência ou vaga aberta. A soma dos motivos pode diferir do déficit. |
| Belgo · CR 66655 | O detalhamento por turno é opcional e exclusivo desse CR. Registre faltas de T ADM, T B e T C e as férias. O sistema calcula os presentes e a variação efetiva. |
| Inspeções · CRs 85080 e 85082 | Informe os veículos inspecionados e o quadro de pessoal. O formulário dispensa o número de veículos programados. |
| Disponibilidade da frota | Nos CRs com esse controle, preencha previstos e disponíveis juntos ou deixe ambos em branco. Se houver menos veículos disponíveis do que o previsto, justifique a diferença. Para veículos adicionais, a observação é opcional. |

No **Belgo**, por exemplo, uma equipe com 20 pessoas planejadas e 22 ativas tem variação de **+2**. Com duas faltas e uma pessoa de férias, o turno fica com **19 presentes** e variação efetiva de **−1**.

## Administração e publicação

Em **Administração**, mantenha supervisores, vínculos com CRs, turnos e unidades. Use **Verificar conexão do servidor** para conferir a configuração da API.

A Vercel acompanha a branch `main`. A página de [fechamento](index.html) usa [report.css](assets/report.css) e compartilha a formatação da prévia, da cópia e do envio em [report-message.js](assets/report-message.js). A [administração](admin.html) e as pastas [api/](api/) e [lib/](lib/) mantêm os cadastros.

Execute `npm run check` para validar a sintaxe dos módulos e rodar os [testes de formatação](test/report-message.test.js). Após uma publicação, confira a API e a prévia de uma mensagem antes de enviá-la.

<details>
<summary>Configuração do servidor e recuperação de acesso</summary>

Configure os valores diretamente na Vercel. Nunca grave credenciais neste repositório público.

| Finalidade | Variáveis de ambiente |
| --- | --- |
| Acesso administrativo inicial e sessões | `ADMIN_PASSWORD` e `SESSION_SECRET` (mínimo de 32 caracteres para o segredo de sessão) |
| Persistência dos cadastros | `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` |

Em [Estado da API](https://reportwhatsapp.vercel.app/api/health), `adminConfigured` e `databaseConfigured` indicam se as configurações necessárias estão presentes. A API informa `ready: true` quando ambas estão configuradas.

### Recuperação de acesso pelo responsável pelo projeto

1. Gere um código aleatório de 32 bytes em base64url e configure temporariamente `ADMIN_RECOVERY_CODE` e `ADMIN_RECOVERY_EXPIRES_AT` em produção. Use uma data de expiração próxima, em ISO 8601 com fuso horário.
2. Republique a versão atual e abra **Administração → Esqueci minha senha**. Informe o código de uso único e defina uma nova senha de 12 a 128 caracteres.
3. Remova as duas variáveis temporárias, republique e confira o acesso. Os cadastros são preservados.

</details>

[Consultar o histórico deste README](https://github.com/pablo1hsantos/inhaus-report-whatsapp/commits/main/README.md)
