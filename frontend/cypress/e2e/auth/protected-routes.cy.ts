describe("Protected Routes", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  it("redirects unauthenticated users to login", () => {
    cy.visit("/users");

    cy.url().should("include", "/login");
  });

  it("allows authenticated users to access dashboard", () => {
    cy.login();

    cy.visit("/");

    cy.url().should("eq", Cypress.config().baseUrl + "/");
  });

  it("allows navigation between protected routes", () => {
    cy.login();

    cy.visit("/users");
    cy.url().should("include", "/users");

    cy.visit("/groups");
    cy.url().should("include", "/groups");

    cy.visit("/");
    cy.url().should("eq", Cypress.config().baseUrl + "/");
  });

  it("protects direct URL access", () => {
    cy.visit("/users");

    cy.url().should("include", "/login");
  });

  it("maintains authenticated session during navigation", () => {
    cy.login();

    cy.visit("/");

    cy.visit("/users");

    cy.url().should("include", "/users");
  });
});