# Fuel Invoice Check

A concept demo with sample data: every fuel invoice, checked against the litres measured in the tank.

- **Overview, Deliveries, Money, Machines**: sample data, worked out from one list of deliveries, invoices and payments (`db.book`).
- **Check a file**: real. It compares three CSV files (deliveries, invoices, payments) inside the browser. Nothing is uploaded or stored.
- **Also possible**: pages from an earlier demo (tap to fuel, map, vehicles, drivers, tags, papers).

## Build and test

    node build.mjs                      # joins src/ into index.html, the manifest and sw.js
    node --test test/match.test.mjs     # checks the matching rules

Edit files in `src/`, never `index.html`. There are no packages to install.

- `src/match.js` reads the files and finds mismatches. The Money screen uses the same code.
- `src/check.js` holds the five main screens. `src/gate.js` says which role sees what.
- `photos/machines.json` lists the machine photos. A machine without its own photo is left out.
- The NFC sticker on Tank C1 opens `#/tank/c1`. Do not change that address.
