import { test, expect } from '@playwright/test';

test.describe('Validación del registro', () => {
  test('muestra errores al dejar campos inválidos', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /registrarse/i }).click();

    const nombre = page.getByPlaceholder('Juan');
    await nombre.fill('A');
    await nombre.blur();
    await expect(page.getByText(/al menos 2 caracteres/i)).toBeVisible();

    const email = page.getByPlaceholder('juan@correo.com');
    await email.fill('correo-invalido');
    await email.blur();
    await expect(page.getByText(/correo electrónico no es válido/i)).toBeVisible();

    await expect(page.getByRole('button', { name: /crear cuenta/i })).toBeDisabled();
    await expect(page.getByText(/corrige los campos marcados/i)).toBeVisible();
  });

  test('bloquea contraseñas que no coinciden', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /registrarse/i }).click();

    await page.locator('#reg-password').fill('Segura12345');
    const confirmar = page.locator('input[aria-label="Confirmar contraseña"]');
    await confirmar.fill('Distinta12345');
    await page.getByRole('button', { name: /crear cuenta/i }).click();

    await expect(page.getByText(/las contraseñas no coinciden/i)).toBeVisible();
  });
});
