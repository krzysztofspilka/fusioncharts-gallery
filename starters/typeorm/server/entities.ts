import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation, Unique } from "typeorm";

@Entity()
export class Country {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("text", { unique: true })
  name!: string;

  @OneToMany(() => Output, (output) => output.country, { cascade: true })
  output!: Relation<Output>[];
}

@Entity()
@Unique(["country", "year"])
export class Output {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("integer")
  year!: number;

  /** Solar electricity made that year, in terawatt-hours. */
  @Column("real")
  twh!: number;

  @ManyToOne(() => Country, (country) => country.output, { onDelete: "CASCADE" })
  country!: Relation<Country>;
}
