/** Frota criada junto com o dono. O contexto `fleet` (003) cuida do resto. */
export class Fleet {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly ownerId: string,
  ) {}

  static forOwner(id: string, owner: { id: string; name: string }): Fleet {
    return new Fleet(id, `Frota de ${owner.name}`, owner.id);
  }
}
