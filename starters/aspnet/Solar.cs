using System.Globalization;

namespace Solar;

/// <summary>Electricity made by solar panels in one year, in terawatt-hours. Source: Ember, checked against IRENA.</summary>
public record Output(string Country, string Region, int Year, decimal Twh)
{
    public static readonly IReadOnlyList<Output> All =
    [
        .. File.ReadLines(Path.Combine(AppContext.BaseDirectory, "solar.csv"))
            .Skip(1)
            .Select(line => line.Split(','))
            .Select(cell => new Output(cell[0], cell[1], int.Parse(cell[2]), decimal.Parse(cell[3], CultureInfo.InvariantCulture))),
    ];
}
