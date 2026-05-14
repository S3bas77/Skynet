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

    cy.visit("/dashboard");

    cy.url().should("include", "/dashboard");
  });

  it("allows navigation between protected routes", () => {
    cy.login();

    cy.visit("/users");
    cy.url().should("include", "/users");

    cy.visit("/groups");
    cy.url().should("include", "/groups");

    cy.visit("/dashboard");
    cy.url().should("include", "/dashboard");
  });

  it("protects direct URL access", () => {
    cy.visit("/dashboard");

    cy.url().should("include", "/login");
  });

  it("maintains authenticated session during navigation", () => {
    cy.login();

    cy.visit("/dashboard");

    cy.visit("/users");

    cy.url().should("include", "/users");
  });
});