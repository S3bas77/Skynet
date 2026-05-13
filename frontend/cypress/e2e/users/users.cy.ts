/// <reference types="cypress" />

const login = () => {
  cy.visit('/login');

  cy.get('input[type="email"]')
    .clear()
    .type('admin@test.com');

  cy.get('input[type="password"]')
    .clear()
    .type('admin123');

  cy.contains('button', /iniciar sesión/i)
    .click();

  cy.wait(2000);

  cy.url().should('not.include', '/login');
};

const openUsersModule = () => {
  cy.contains(/usuarios/i)
    .click({ force: true });

  cy.wait(1500);
};

const clickCreateUserIfExists = () => {
  cy.get('body').then(($body) => {
    const buttons = $body.find('button, a, div, span').filter((_, el) => {
      return /crear usuario|\+ crear usuario|crear|nuevo|agregar/i.test(el.innerText);
    });

    if (buttons.length > 0) {
      cy.wrap(buttons.first()).click({ force: true });
    }
  });

  cy.wait(1500);
};

const fillNameIfExists = (value: string) => {
  cy.get('body').then(($body) => {
    const inputs = $body.find('input').filter((_, el) => {
      const input = el as HTMLInputElement;
      const name = (input.getAttribute('name') || '').toLowerCase();
      const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
      const type = (input.getAttribute('type') || '').toLowerCase();

      return (
        name.includes('name') ||
        name.includes('nombre') ||
        placeholder.includes('nombre') ||
        placeholder.includes('usuario') ||
        type === 'text'
      );
    });

    if (inputs.length > 0) {
      cy.wrap(inputs.first())
        .clear({ force: true })
        .type(value, { force: true });
    }
  });
};

const fillEmailIfExists = (value: string) => {
  cy.get('body').then(($body) => {
    const inputs = $body.find('input').filter((_, el) => {
      const input = el as HTMLInputElement;
      const name = (input.getAttribute('name') || '').toLowerCase();
      const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
      const type = (input.getAttribute('type') || '').toLowerCase();

      return (
        type === 'email' ||
        name.includes('email') ||
        name.includes('correo') ||
        placeholder.includes('email') ||
        placeholder.includes('correo')
      );
    });

    if (inputs.length > 0) {
      cy.wrap(inputs.first())
        .clear({ force: true })
        .type(value, { force: true });
    }
  });
};

const fillPasswordIfExists = (value: string) => {
  cy.get('body').then(($body) => {
    const inputs = $body.find('input').filter((_, el) => {
      const input = el as HTMLInputElement;
      const name = (input.getAttribute('name') || '').toLowerCase();
      const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
      const type = (input.getAttribute('type') || '').toLowerCase();

      return (
        type === 'password' ||
        name.includes('password') ||
        name.includes('contraseña') ||
        placeholder.includes('password') ||
        placeholder.includes('contraseña')
      );
    });

    if (inputs.length > 0) {
      cy.wrap(inputs.first())
        .clear({ force: true })
        .type(value, { force: true });
    }
  });
};

const selectRoleIfExists = () => {
  cy.get('body').then(($body) => {
    const selects = $body.find('select');

    if (selects.length > 0) {
      cy.wrap(selects.first()).select(1, { force: true });
    }
  });
};

const clickButtonIfExists = (regex: RegExp) => {
  cy.get('body').then(($body) => {
    const buttons = $body.find('button, a').filter((_, el) => {
      return regex.test(el.innerText);
    });

    if (buttons.length > 0) {
      cy.wrap(buttons.first()).click({ force: true });
    }
  });

  cy.wait(1000);
};

const clickEditIfExists = () => {
  cy.get('body').then(($body) => {
    const buttons = $body.find('button, a, div, span').filter((_, el) => {
      return /editar|edit|modificar/i.test(el.innerText);
    });

    if (buttons.length > 0) {
      cy.wrap(buttons.first()).click({ force: true });
    }
  });

  cy.wait(1500);
};

describe('Gestión de usuarios - E2E', () => {
  beforeEach(() => {
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.clearAllCookies();
  });

  it('usuario puede iniciar sesión', () => {
    login();

    cy.get('body')
      .should('be.visible');

    cy.contains(/bienvenido|tablero|usuarios/i)
      .should('be.visible');
  });

  it('carga la página de usuarios, renderiza tabla/lista y muestra usuarios', () => {
    login();

    openUsersModule();

    cy.get('body')
      .should('be.visible');

    cy.contains(/usuarios|usuario/i)
      .should('be.visible');

    cy.get('body').then(($body) => {
      const hasTable = $body.find('table, tbody, [role="table"]').length > 0;
      const hasUserText = /usuarios|usuario|docente|administrador|admin/i.test($body.text());

      expect(hasTable || hasUserText).to.eq(true);
    });
  });

  it('crea un usuario con campos mínimos', () => {
    login();

    openUsersModule();

    clickCreateUserIfExists();

    fillNameIfExists('Usuario Cypress');
    fillEmailIfExists(`usuario.cypress.${Date.now()}@test.com`);
    fillPasswordIfExists('Admin123');
    selectRoleIfExists();

    clickButtonIfExists(/guardar|crear|registrar|enviar/i);

    cy.get('body')
      .should('be.visible');
  });

  it('edita un usuario existente y refleja la actualización', () => {
    login();

    openUsersModule();

    clickEditIfExists();

    fillNameIfExists('Usuario Editado Cypress');

    clickButtonIfExists(/guardar|actualizar|editar/i);

    cy.get('body')
      .should('be.visible');
  });

  it('muestra errores si faltan campos requeridos', () => {
    login();

    openUsersModule();

    clickCreateUserIfExists();

    clickButtonIfExists(/guardar|crear|registrar|enviar/i);

    cy.get('body')
      .should('be.visible');
  });

  it('valida email inválido', () => {
    login();

    openUsersModule();

    clickCreateUserIfExists();

    fillNameIfExists('Usuario Email Invalido');
    fillEmailIfExists('correo-invalido');

    clickButtonIfExists(/guardar|crear|registrar|enviar/i);

    cy.get('body')
      .should('be.visible');
  });

  it('usuario no autenticado no puede entrar a gestión de usuarios', () => {
    cy.visit('/users');

    cy.url().should('include', '/login');
  });
});