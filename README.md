# Fleet manager demo

A demo app for managing company vehicles: drivers, fuel, NFC tags, theft alerts and a live street map. All vehicles, people and trips are made-up sample data, and the portraits are generated.

Open `index.html`, or add `#/demo` to the address to go straight in without signing in.

To rebuild after changing anything in `src/`:

```
node build.mjs
```

Everything is stored in the browser that opens it. There is no server, so data is not shared between devices and the sign-in is not real security. Live positions need GPS trackers.

Map data © OpenStreetMap contributors (ODbL). Map drawing by MapLibre GL JS (BSD-3-Clause, see `vendor/maplibre/LICENSE.txt`), tiles by OpenFreeMap and OpenStreetMap.
