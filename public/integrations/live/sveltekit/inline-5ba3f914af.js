
				{
					__sveltekit_1nj36jh = {
						base: new URL(".", location).pathname.slice(0, -1),
						version: "1798229442334"
					};

					const element = document.currentScript.parentElement;

					import("./_app/immutable/entry/start.DljQIuQW.js").then(async (kit) => {
						kit.init(__sveltekit_1nj36jh);
						const app = await import("./_app/immutable/entry/app.Ce02KpLJ.js");
						kit.start(app, element);
					});
				}
			