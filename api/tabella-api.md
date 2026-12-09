| METODO | URL                                  | CHE COSA FA                                                                                      | SUCCESSO |
| ------ | ------------------------------------ | ------------------------------------------------------------------------------------------------ | -------- |
| POST   | /api/utenti/register                 | Registra un nuovo utente                                                                         | 201      |
| POST   | /api/utenti/login                    | Autenticazione utente e rilascio token/sessione                                                  | 200      |
| GET    | /api/utenti/dipendenti               | Elenco dipendenti (solo Referente, per assegnazioni e filtri)                                    | 200      |
| GET    | /api/categorie                       | Elenco categorie dei corsi disponibili                                                           | 200      |
| GET    | /api/corsi                           | Elenco corsi (filtri: categoria, attivo)                                                         | 200      |
| GET    | /api/corsi/{id}                      | Dettaglio di un singolo corso                                                                    | 200      |
| POST   | /api/corsi                           | Crea un nuovo corso (solo Referente)                                                             | 201      |
| PUT    | /api/corsi/{id}                      | Modifica un corso esistente (solo Referente)                                                     | 200      |
| PUT    | /api/corsi/{id}/disattiva            | Disattiva un corso (solo Referente)                                                              | 200      |
| DELETE | /api/corsi/{id}                      | Elimina un corso se senza assegnazioni collegate (solo Referente)                                | 204      |
| GET    | /api/assegnazioni-corsi              | Elenco assegnazioni (Dipendente: solo proprie; Referente: tutte; filtri: stato, categoria, corso, dipendente) | 200      |
| GET    | /api/assegnazioni-corsi/{id}         | Dettaglio di una singola assegnazione                                                            | 200      |
| POST   | /api/assegnazioni-corsi              | Assegna un corso attivo a un dipendente (solo Referente)                                         | 201      |
| PUT    | /api/assegnazioni-corsi/{id}         | Modifica un'assegnazione (solo Referente)                                                        | 200      |
| PUT    | /api/assegnazioni-corsi/{id}/completa| Segna un'assegnazione come completata (Dipendente solo sulle proprie)                            | 200      |
| PUT    | /api/assegnazioni-corsi/{id}/annulla | Annulla un'assegnazione (solo Referente)                                                         | 200      |
| DELETE | /api/assegnazioni-corsi/{id}         | Elimina un'assegnazione (solo Referente)                                                         | 204      |
| GET    | /api/statistiche/academy             | Riepilogo assegnazioni/completamenti/% per mese e categoria (solo Referente; filtri: mese, categoria, dipendente) | 200      |
