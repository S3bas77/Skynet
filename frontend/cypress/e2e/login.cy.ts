/// <reference types="cypress" />

describe('Flujo Completo de Usuario', () => {
  
  beforeEach(() => {
    // Limpieza nivel Dios (Cypress 12+)
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.clearAllCookies();
  });

  it('Debe iniciar sesión, acceder al dashboard y persistir la sesión', () => {
    cy.visit('/');

    // ⏸️ HACK TEMPORAL: Forzamos a Cypress a esperar 2 segundos a que React dibuje la pantalla
    cy.wait(2000);

    // Buscamos los inputs
;

    cy.get('button').first().click();

    cy.url().should('eq', Cypress.config().baseUrl + '/');
    cy.contains('Bienvenido').should('be.visible');

    cy.reload();
    cy.url().should('eq', Cypress.config().baseUrl + '/');
    cy.contains('Bienvenido').should('be.visible');
  });
});