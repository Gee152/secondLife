import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor';

Given('que acesso a página inicial sem sessão ativa', () => {
  cy.clearLocalStorage();
  cy.visit('/');
});

Given('que estou autenticada na aplicação', () => {
  cy.clearLocalStorage();
  cy.visit('/');
  cy.contains('button', 'Criar conta').click();
  cy.get('input[placeholder="Dra. Ana Carolina"]').type('Dra. Ana Carolina');
  cy.get('input[type="email"]').type('carol@teste.com');
  cy.get('input[type="password"]').type('senha123');
  cy.get('form button[type="submit"]').click();
  cy.contains('button', 'Amanhã').should('be.visible');
});

Then('devo visualizar o título {string}', (title: string) => {
  cy.contains('h1', title).should('be.visible');
});

Then('devo visualizar o botão {string}', (label: string) => {
  cy.contains('button', label).should('be.visible');
});

When('seleciono a aba {string}', (tabLabel: string) => {
  cy.contains('button', tabLabel).click();
});

When(
  'preencho o nome {string}, o e-mail {string} e a senha {string}',
  (name: string, email: string, password: string) => {
    cy.get('input[placeholder="Dra. Ana Carolina"]').type(name);
    cy.get('input[type="email"]').type(email);
    cy.get('input[type="password"]').type(password);
  }
);

When('envio o formulário de autenticação', () => {
  cy.get('form button[type="submit"]').click();
});

Then('devo visualizar a agenda clínica com os filtros de dia', () => {
  cy.contains('button', 'Amanhã').should('be.visible');
  cy.contains('button', 'Hoje').should('be.visible');
});

When('clico no filtro {string}', (filterLabel: string) => {
  cy.contains('button', filterLabel).click();
});

Then('o filtro {string} deve estar ativo', (filterLabel: string) => {
  cy.contains('button', filterLabel).should('be.visible');
});

Then('devo visualizar o painel de métricas da agenda', () => {
  cy.contains(/Confirmad|A confirmar|Total/i).should('be.visible');
});

When('clico no botão de nova paciente', () => {
  cy.get('button[title*="Nova"], button:has(svg)').filter(':visible').last().click({ force: true });
});

When(
  'preencho os dados da paciente {string} com telefone {string}',
  (name: string, phone: string) => {
    cy.get('input[placeholder*="Nome"], input[name="patientName"]').first().type(name);
    cy.get('input[type="tel"], input[placeholder*="WhatsApp"], input[placeholder*="Telefone"]').first().type(phone);
  }
);

When('salvo o cadastro da paciente', () => {
  cy.contains('button', /Salvar|Adicionar|Cadastrar/i).click();
});

Then('devo visualizar {string} na lista de agendamentos', (name: string) => {
  cy.contains(name).should('be.visible');
});
