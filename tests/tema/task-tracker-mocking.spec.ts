// Sesiunea 16 – API Mocking: testezi interfața izolată de backend.
// page.route() interceptează cererile spre https://jsonplaceholder.typicode.com/todos înainte să plece
// din browser: le poți răspunde tu, le poți modifica sau poți simula o eroare de server.
// Completează TODO-urile 1–12. Șterge toate TODO-urile înainte de Submit!

// TODO 1: importă test și expect din '@playwright/test'

// Datele pe care le trimitem noi în locul serverului (aceeași formă ca la jsonplaceholder)
const TASKURI_SIMULATE = [
  { userId: 1, id: 1, title: 'Task simulat: verificare login', completed: false },
  { userId: 1, id: 2, title: 'Task simulat: raport de bug', completed: false },
  { userId: 1, id: 3, title: 'Task simulat: test de regresie', completed: false },
];

test.describe('Task Tracker – API Mocking (M16)', () => {
  // TODO 2: în test.beforeEach închide automat pop-up-ul promo (addLocatorHandler, butonul „Nu, mulțumesc”).
  //         Fără goto aici: fiecare test își pune întâi rutele, apoi deschide pagina.

  test('lista afișează datele simulate, nu pe cele de pe server', async ({ page }) => {
    // TODO 3: interceptează cererea listei (adresa se termină cu todos?_limit=5) și răspunde cu
    //         TASKURI_SIMULATE (json); deschide pagina și verifică numărul de rânduri și un titlu simulat
  });

  test('eroarea 500 afișează mesajul de eroare', async ({ page }) => {
    // TODO 4: răspunde la cererea listei cu status 500
    // TODO 5: verifică mesajul „Eroare la aducerea datelor!” și că lista e goală
  });

  test('răspunsul real, modificat în timp real', async ({ page }) => {
    // TODO 6: ia răspunsul real (route.fetch), schimbă titlul primului task și trimite-l mai departe
  });

  test('POST interceptat: cererea trimisă și răspunsul simulat', async ({ page }) => {
    // TODO 7: citește corpul cererii POST (postDataJSON) și răspunde cu 201 Created;
    //         adaugă un task cu prioritatea high și verifică rândul nou și datele trimise
  });

  test('ștergerea eșuată: alerta apare și rândul rămâne', async ({ page }) => {
    // TODO 8: lista simulată + ștergerea eșuată (500 pe cererile spre todos/<id>); prinde alerta nativă,
    //         verifică mesajul și închide-o
    // TODO 9: verifică că rândul a rămas în listă
  });
});

// TODO 10: rutele pentru listă se pun ÎNAINTE de page.goto
// TODO 11: await pe page.route și pe route.fulfill / route.fetch
// TODO 12: fără pauze fixe, pause(), .only sau verificări „fotografie”
