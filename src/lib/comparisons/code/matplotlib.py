import matplotlib.pyplot as plt

countries = ["Japan", "Germany", "Brazil", "Spain", "Italy"]
twh = [96.8, 74.1, 70.7, 58.3, 36]


def draw(path, dark):
    with plt.style.context("dark_background" if dark else "default"):
        fig, ax = plt.subplots(figsize=(4.8, 3), layout="constrained")
        ax.bar(countries, twh, color=["C0", "C1", "C2", "C3", "C4"])
        ax.set_ylabel("TWh")
        ax.spines[["top", "right"]].set_visible(False)
        fig.savefig(path, dpi=200, transparent=True)
        plt.close(fig)
