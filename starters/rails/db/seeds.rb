# Electricity made by solar panels each year, in terawatt-hours. Source: Ember, checked against IRENA.
File.readlines(File.join(__dir__, "solar.csv"), chomp: true).drop(1).each do |line|
  country, _region, year, twh = line.split(",")
  Country.find_or_create_by!(name: country).outputs.find_or_create_by!(year:) { |output| output.twh = twh }
end
