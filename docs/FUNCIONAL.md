# Documentação Funcional — Como o App Funciona

Este guia explica o funcionamento do sistema no dia a dia da **Dra. Ana Carolina**.

---

## 1. Acesso Seguro (Login e Cadastro)
- Ao abrir o app, é exibida a tela de **Entrar / Criar conta**.
- A sessão é protegida por token **JWT** e os dados offline ficam criptografados no aparelho.
- Ao clicar em **Sair** no cabeçalho, a sessão e o cache local são limpos automaticamente (conformidade LGPD).

---

## 2. Agenda Diária (`Amanhã` e `Hoje`)
- **Amanhã** (aba padrão): lista as sessões do dia seguinte para confirmação rápida em menos de 3 minutos.
- **Hoje**: lista os atendimentos do dia atual.
- Em cada card de paciente você pode:
  - **WhatsApp**: abre a conversa no WhatsApp com mensagem pronta e personalizada (`{nome}`, `{data}`, `{horario}`).
  - **Status**: abre o seletor rápido com os 6 estados: `A confirmar`, `Confirmado`, `Avaliação`, `Faltou`, `Liberada` e `Não atendo mais`.
  - **Prontuário**: abre o prontuário pélvico da paciente.
  - **Tocar no nome da paciente**: abre o modal para editar nome, telefone WhatsApp, data, horário, estado, tipo de plano e observações.

---

## 3. Cadastro de Paciente (`+ Novo`)
- Botão **+ Novo** no cabeçalho abre o cadastro rápido com foco no **Telefone WhatsApp**.
- Permite escolher data e horário, estado inicial e **Tipo de Plano** (`Particular`, `Unimed`, `Bradesco Saúde`, `SulAmérica`, `Pacote Mensal`, `Outro`).
- O botão **+** ao lado do plano permite cadastrar novos planos de saúde na hora.

---

## 4. Dashboard de Agenda (`Dia`, `Semana`, `Mês`) e Relatórios
- Na aba **Agenda**, a visão padrão é a **Semana vigente** com o dia atual destacado.
- É possível alternar entre **Dia**, **Semana** e **Mês** e tocar em qualquer dia para ver os atendimentos.
- Na barra **Relatório**, os botões **WhatsApp** e **E-mail** abrem um modal para informar o número ou e-mail de destino e enviar a lista formatada dos atendimentos do período escolhido.

---

## 5. Prontuário Pélvico
- Exibe **Anamnese resumida**, escalas **Oxford (0–5)**, **PERFECT (P/E)**, **EVA (0–10)** e histórico de evoluções.
- Permite registrar uma **Nova Evolução** diretamente pelo celular, mesmo offline.

---

## 6. Lembrete Automático (Configuração Root)
- O ícone de **engrenagem** no cabeçalho permite ao usuário dono do app:
  - Ativar/desativar o envio automático.
  - Definir quantos minutos antes do atendimento enviar (padrão: **30 min**).
  - Personalizar o texto da mensagem automática com `{nome}`, `{horario}` e `{minutos}`.

---

## 7. Instalação como App (PWA)
- O botão **App** no cabeçalho instala o aplicativo na tela inicial do celular (Android/iOS) para abertura em tela cheia e funcionamento offline.
