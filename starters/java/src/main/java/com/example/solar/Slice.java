package com.example.solar;

import java.util.List;

/** One slice of the chart, and the ring of slices around it. FusionCharts reads the same three names. */
public record Slice(String label, double value, List<Slice> category) {
    static Slice of(String label, List<Slice> ring) {
        return new Slice(label, ring.stream().mapToDouble(Slice::value).sum(), ring);
    }
}
