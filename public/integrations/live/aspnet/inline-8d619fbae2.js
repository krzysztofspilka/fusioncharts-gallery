
FusionCharts && FusionCharts.ready(function () {
if (FusionCharts("solar") ) FusionCharts("solar").dispose();
var chart_solar = new FusionCharts({
"height" : "420", 
"dataFormat" : "json", 
"renderAt" : "solar_div", 
"width" : "100%", 
"type" : "marimekko", 
"id" : "solar", 
"dataSource" : {"chart":{"theme":"page","numberSuffix":" TWh","plotToolText":"\u003Cb\u003E$seriesName\u003C/b\u003E in $label\u003Cbr\u003E$dataValue, $percentValue of the year"},"categories":[{"category":[{"label":"2019"},{"label":"2020"},{"label":"2021"},{"label":"2022"},{"label":"2023"},{"label":"2024"}]}],"dataset":[{"seriesName":"China","data":[{"value":224},{"value":261.1},{"value":327},{"value":427.3},{"value":584.2},{"value":839}]},{"seriesName":"United States","data":[{"value":106.9},{"value":130.7},{"value":164.4},{"value":205.1},{"value":238.9},{"value":303.8}]},{"seriesName":"Japan","data":[{"value":67.4},{"value":75.7},{"value":84.2},{"value":91.1},{"value":96.4},{"value":96.8}]},{"seriesName":"Germany","data":[{"value":45.2},{"value":49.5},{"value":49.3},{"value":60.3},{"value":63.9},{"value":74.1}]},{"seriesName":"Brazil","data":[{"value":6.7},{"value":10.7},{"value":16.8},{"value":30.1},{"value":50.6},{"value":70.7}]},{"seriesName":"Spain","data":[{"value":15.1},{"value":20.7},{"value":27.1},{"value":35.7},{"value":48.6},{"value":58.3}]},{"seriesName":"Italy","data":[{"value":23.7},{"value":24.9},{"value":25},{"value":28.1},{"value":30.7},{"value":36}]},{"seriesName":"France","data":[{"value":12},{"value":13.1},{"value":15.3},{"value":19.3},{"value":22.6},{"value":25.1}]}]}, 
}).render();
});
