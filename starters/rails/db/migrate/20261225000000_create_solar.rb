class CreateSolar < ActiveRecord::Migration[8.1]
  def change
    create_table :countries do |t|
      t.string :name, null: false, index: { unique: true }
    end

    create_table :outputs do |t|
      t.references :country, null: false, foreign_key: true
      t.integer :year, null: false
      t.float :twh, null: false
    end
  end
end
