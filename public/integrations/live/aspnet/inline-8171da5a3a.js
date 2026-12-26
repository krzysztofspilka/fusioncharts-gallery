
FusionCharts && FusionCharts.ready(function () {
if (FusionCharts("solar") ) FusionCharts("solar").dispose();
var chart_solar = new FusionCharts({
"height" : "420", 
"dataFormat" : "json", 
"renderAt" : "solar_div", 
"width" : "100%", 
"type" : "marimekko", 
"id" : "solar", 
"dataSource" : {"chart":{"theme":"page","numberSuffix":" TWh","plotToolText":"\u003Cb\u003E$seriesName\u003C/b\u003E in $label\u003Cbr\u003E$dataValue, $percentValue of the year"},"categories":[{"category":[{"label":"2019"},{"label":"2020"},{"label":"2021"},{"label":"2022"},{"label":"2023"},{"label":"2024"}]}],"dataset":[{"seriesName":"Asia","data":[{"value":291.4},{"value":336.8},{"value":411.2},{"value":518.4},{"value":680.6},{"value":935.8}]},{"seriesName":"Americas","data":[{"value":113.6},{"value":141.4},{"value":181.2},{"value":235.2},{"value":289.5},{"value":374.5}]},{"seriesName":"Europe","data":[{"value":96.0},{"value":108.2},{"value":116.7},{"value":143.4},{"value":165.8},{"value":193.5}]}]}, 
}).render();
});
