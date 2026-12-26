class CountriesController < ApplicationController
  def index
    @order = params.fetch(:order, Country::ORDERS.first)
    @countries = Country.includes(:outputs).sort_by { |country| -country.public_send(@order) }
  end
end
