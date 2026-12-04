import { test, expect } from '@playwright/test';

const tecnicoUsuario = process.env.E2E_TECNICO_USERNAME;
const tecnicoClave = process.env.E2E_TECNICO_PASSWORD;

test.describe('Autorización del rol Técnico', () => {
  test.skip(!tecnicoUsuario || !tecnicoClave, 'Requiere E2E_TECNICO_USERNAME y E2E_TECNICO_PASSWORD');

  test('no muestra acciones para crear tickets', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#login-username').fill(tecnicoUsuario!);
    await page.locator('#login-password').fill(tecnicoClave!);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await page.waitForURL(/\/dashboard/, { timeout: 15_000 });
    await expect(page.getByRole('button', { name: /nuevo ticket/i })).toHaveCount(0);

    await page.goto('/tickets');
    await expect(page.getByRole('button', { name: /nuevo ticket/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /crear nuevo ticket/i })).toHaveCount(0);
  });
});
