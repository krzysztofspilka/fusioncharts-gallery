class Country < ApplicationRecord
  ORDERS = %w[output growth].freeze

  has_many :outputs, -> { order(:year) }

  # What it made in the last year, in terawatt-hours.
  def output = outputs.last.twh

  # How much more that was than the year before, in percent.
  def growth = (output / outputs[-2].twh - 1) * 100
end
