Rails.application.routes.draw do
  root "countries#index"
  get "by/:order", to: "countries#index", constraints: { order: Regexp.union(Country::ORDERS) }, as: :ordered
end
