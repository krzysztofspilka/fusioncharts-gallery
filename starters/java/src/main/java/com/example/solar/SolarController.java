package com.example.solar;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.TreeMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class SolarController {
    private record Row(String country, String region, int year, double twh) {}

    private final List<Row> rows;

    SolarController(@Value("classpath:solar.csv") Resource file) throws IOException {
        rows = file.getContentAsString(StandardCharsets.UTF_8)
                .lines()
                .skip(1)
                .map(line -> line.split(","))
                .map(cell -> new Row(cell[0], cell[1], Integer.parseInt(cell[2]), Double.parseDouble(cell[3])))
                .toList();
    }

    /** The world in the middle, its regions around it, and the countries on the outside. */
    @GetMapping("/api/solar")
    Slice solar(@RequestParam int year) {
        var slices = mapping((Row row) -> new Slice(row.country(), row.twh(), List.of()), toList());
        var regions = rows.stream().filter(row -> row.year() == year).collect(groupingBy(Row::region, TreeMap::new, slices));
        if (regions.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "There are no figures for " + year);
        var rings = regions.entrySet().stream().map(region -> Slice.of(region.getKey(), region.getValue())).toList();
        return Slice.of("Eight countries", rings);
    }
}
