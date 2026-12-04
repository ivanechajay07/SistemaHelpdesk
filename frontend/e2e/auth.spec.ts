import { test, expect } from '@playwright/test';

test.describe('Autenticación', () => {
  test('muestra el formulario de inicio de sesión', async ({ page }) => {
    await page.goto('/login');

    await expect(page.locator('#login-username')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /iniciar sesión/i })).toBeVisible();
  });

  test('permite cambiar entre tema claro y oscuro', async ({ page }) => {
    await page.goto('/login');

    const html = page.locator('html');
    const antes = await html.getAttribute('class');
    await page.getByTitle(/cambiar a modo (claro|oscuro)/i).click();

    await expect
      .poll(async () => {
        const despues = await html.getAttribute('class');
        return (antes ?? '').includes('dark') !== (despues ?? '').includes('dark');
      })
      .toBe(true);
  });

  test('rechaza credenciales inválidas', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#login-username').fill('usuario.invalido@example.com');
    await page.locator('#login-password').fill('ClaveIncorrecta123');
    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page.getByText(/credenciales inválidas|no se pudo conectar|error/i).first()).toBeVisible();
  });
});
