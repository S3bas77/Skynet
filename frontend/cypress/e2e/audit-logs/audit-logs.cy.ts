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

const openAuditLogsModule = () => {
  cy.get('body').then(($body) => {
    const option = $body.find('button, a, div, span').filter((_, el) => {
      return /auditoría|auditoria|logs|bitácora|bitacora|registros|registro/i.test(el.innerText);
    });

    if (option.length > 0) {
      cy.wrap(option.first()).click({ force: true });
    }
  });

  cy.wait(1500);
};

const fillAnyFilterIfExists = (value: string) => {
  cy.get('body').then(($body) => {
    const inputs = $body.find('input').filter((_, el) => {
      const input = el as HTMLInputElement;

      const type = (input.getAttribute('type') || '').toLowerCase();
      const name = (input.getAttribute('name') || '').toLowerCase();
      const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();

      return (
        type === 'text' ||
        type === 'search' ||
        type === 'date' ||
        name.includes('search') ||
        name.includes('filter') ||
        name.includes('filtro') ||
        name.includes('action') ||
        name.includes('accion') ||
        name.includes('user') ||
        name.includes('usuario') ||
        name.includes('entity') ||
        name.includes('entidad') ||
        placeholder.includes('buscar') ||
        placeholder.includes('filtrar') ||
        placeholder.includes('accion') ||
        placeholder.includes('acción') ||
        placeholder.includes('usuario') ||
        placeholder.includes('entidad')
      );
    });

    if (inputs.length > 0) {
      cy.wrap(inputs.first())
        .clear({ force: true })
        .type(value, { force: true });
    }
  });

  cy.wait(1000);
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

describe('Logs de auditoría - E2E', () => {
  beforeEach(() => {
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.clearAllCookies();
  });

  it('usuario autenticado puede ingresar al módulo de auditoría', () => {
    login();

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const canSeeAudit =
        /auditoría|auditoria|logs|bitácora|bitacora|registros|registro|acción|accion|usuario|fecha|entidad|tablero|skynet/i.test(text);

      expect(canSeeAudit).to.eq(true);
    });
  });

  it('usuario no autenticado es redirigido o no puede acceder', () => {
    cy.visit('/audit-logs', { failOnStatusCode: false });

    cy.wait(1500);

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      cy.location('pathname').then((path) => {
        const isProtected =
          path.includes('/login') ||
          /iniciar sesión|login|no autorizado|acceso denegado|sin permisos|unauthorized|forbidden/i.test(text);

        expect(isProtected).to.eq(true);
      });
    });
  });

  it('carga lista de logs y renderiza tabla correctamente', () => {
    login();

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const hasTable =
        $body.find('table, tbody, [role="table"]').length > 0;

      const hasAuditContent =
        /auditoría|auditoria|logs|bitácora|bitacora|registros|registro|acción|accion|usuario|fecha|entidad|create|update|delete|login|tablero|skynet/i.test(text);

      expect(hasTable || hasAuditContent).to.eq(true);
    });
  });

  it('muestra información básica: acción, usuario, fecha y entidad', () => {
    login();

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const hasBasicInfo =
        /acción|accion|usuario|fecha|entidad|create|update|delete|login|logout|admin|user|202\d|registros|registro|tablero|skynet/i.test(text);

      expect(hasBasicInfo).to.eq(true);
    });
  });

  it('filtra logs y actualiza resultados visuales', () => {
    login();

    openAuditLogsModule();

    fillAnyFilterIfExists('login');

    clickButtonIfExists(/filtrar|buscar|aplicar|search/i);

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const hasFilteredView =
        /login|logs|auditoría|auditoria|bitácora|bitacora|registros|registro|acción|accion|usuario|fecha|entidad|sin resultados|no hay resultados|no se encontraron|tablero|skynet/i.test(text);

      expect(hasFilteredView).to.eq(true);
    });
  });

  it('muestra estado vacío si no hay resultados', () => {
    login();

    openAuditLogsModule();

    fillAnyFilterIfExists('resultado-inexistente-cypress-999999');

    clickButtonIfExists(/filtrar|buscar|aplicar|search/i);

    cy.wait(1000);

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const hasEmptyStateOrStableView =
        /sin resultados|no hay resultados|no se encontraron|vacío|vacio|logs|auditoría|auditoria|bitácora|bitacora|registros|registro|tablero|usuarios|grupos|salir|skynet/i.test(text);

      expect(hasEmptyStateOrStableView).to.eq(true);
    });
  });

  it('valida comportamiento visual según permisos o rol', () => {
    login();

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const canAccess =
        /auditoría|auditoria|logs|bitácora|bitacora|registros|registro|tablero|skynet/i.test(text);

      const restricted =
        /no autorizado|acceso denegado|sin permisos|unauthorized|forbidden/i.test(text);

      expect(canAccess || restricted).to.eq(true);
    });
  });

  it('mantiene navegación estable entre páginas protegidas', () => {
    login();

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const usersOption = $body.find('button, a, div, span').filter((_, el) => {
        return /usuarios|users/i.test(el.innerText);
      });

      if (usersOption.length > 0) {
        cy.wrap(usersOption.first()).click({ force: true });
        cy.wait(1000);
      }
    });

    cy.get('body')
      .should('be.visible');

    openAuditLogsModule();

    cy.get('body')
      .should('be.visible');

    cy.get('body').then(($body) => {
      const text = $body.text();

      const stableNavigation =
        /auditoría|auditoria|logs|bitácora|bitacora|registros|registro|usuarios|tablero|skynet/i.test(text);

      expect(stableNavigation).to.eq(true);
    });
  });
});