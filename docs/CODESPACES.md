# ALDE i Codespaces – prøv og endre appen med AI

Kjør ALDE i nettleseren og be AI-en endre den, uten å installere noe og uten naisdevice.
Appen kjører i **mock-modus**: all data er oppdiktet. Ingenting du gjør her påvirker ekte saker,
og endringene forsvinner når codespacet slettes.

## Du trenger

- En GitHub-bruker som er med i `navikt`
- Copilot-lisens

## 1. Start

Klikk:

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/navikt/pensjon-alde?ref=sp-forvaltning%2Falde-registrere-trygdetid)

Velg **Create codespace**. Første oppstart tar noen minutter.

Når den er klar ser du:

- **Appen** (ALDE) i midten.
- **Copilot Chat** til høyre.

Dukker ikke appen opp: åpne kommandopaletten (`Ctrl/Cmd + Shift + P`), skriv «Ports: Focus on Ports View», og klikk på forstørrelsesglasset ved «ALDE (mock)».

## 2. Be om endringer

Skriv i chatten hva du vil ha, for eksempel:

> «I trygdetid-tabellen: vis land med fullt navn i stedet for landkode, og legg summen nederst.»

Appen oppdaterer seg av seg selv. Be om justeringer til du er fornøyd.
Spør AI-en om noe skal vurderes («Allow»), er det trygt å godta – du jobber i en kopi.

## 3. Ferdig

- **Bare prøving?** Lukk fanen. Codespacet stopper etter en stund og kan slettes på <https://github.com/codespaces>.
- **Vil du beholde noe?** Skriv i chatten: «Lag en pull request med endringene og en kort beskrivelse.» En utvikler tar den videre.

## Gjenoppta senere

Gå til <https://github.com/codespaces> og åpne codespacet igjen. Appen starter på nytt av seg selv.
