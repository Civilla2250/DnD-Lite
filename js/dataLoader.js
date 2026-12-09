export async function readCatalogs(manifestPath = "./data/manifest.json") {
    const manifestResponse = await fetch(manifestPath);
    if (!manifestResponse.ok) {
        throw new Error(`Nie udało się wczytać manifestu (${manifestResponse.status}).`);
    }

    const manifest = await manifestResponse.json();
    const entries = await Promise.all(Object.entries(manifest.catalogs).map(async ([name, path]) => {
        const response = await fetch(new URL(`../data/${path}`, new URL(manifestPath, window.location.href)));
        if (!response.ok) {
            throw new Error(`Nie udało się wczytać katalogu ${path} (${response.status}).`);
        }
        return [name, await response.json()];
    }));

    const configResponse = await fetch(new URL(`../data/${manifest.config}`, new URL(manifestPath, window.location.href)));
    if (!configResponse.ok) {
        throw new Error(`Nie udało się wczytać konfiguracji ${manifest.config} (${configResponse.status}).`);
    }

    return {manifest, catalogs: Object.fromEntries(entries), config: await configResponse.json()};
}
