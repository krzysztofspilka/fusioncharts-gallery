require_relative "boot"

require "rails"
require "active_record/railtie"
require "action_controller/railtie"
require "action_view/railtie"

Bundler.require(*Rails.groups)

module Solar
  class Application < Rails::Application
    config.load_defaults 8.1
  end
end
