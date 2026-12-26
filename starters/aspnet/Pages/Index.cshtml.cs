using System.Text.Json;
using FusionCharts.Charts;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Solar.Pages;

public class IndexModel : PageModel
{
    private const int FirstYear = 2019;

    public string By { get; private set; } = "";
    public string Chart { get; private set; } = "";

    /// <summary>One block for each group and year. The wider the year, the more was made in it.</summary>
    public void OnGet(string by = "country")
    {
        By = by;
        var rows = Output.All.Where(row => row.Year >= FirstYear).ToLookup(row => row.Year);
        var groups = Output.All.GroupBy(row => by == "region" ? row.Region : row.Country);
        var source = new
        {
            chart = new { theme = "page", numberSuffix = " TWh", plotToolText = "<b>$seriesName</b> in $label<br>$dataValue, $percentValue of the year" },
            categories = new[] { new { category = rows.Select(year => new { label = $"{year.Key}" }) } },
            dataset = groups.Select(group => new
            {
                seriesName = group.Key,
                data = rows.Select(year => new { value = group.Where(row => row.Year == year.Key).Sum(row => row.Twh) }),
            }),
        };
        // The serializer writes "<" as a code, so no text in the data can close the script tag that the package makes.
        Chart = new Chart("marimekko", "solar", "100%", "420", "json", JsonSerializer.Serialize(source)).Render();
    }
}
