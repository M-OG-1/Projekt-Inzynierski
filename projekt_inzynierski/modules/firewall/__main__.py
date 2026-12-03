"""Quick local inspection: python -m projekt_inzynierski.modules.firewall."""
import argparse
import json

from .catalog import FIREWALL_CURRICULUM


def main() -> None:
    parser = argparse.ArgumentParser(description="Preview the firewall education plan")
    parser.add_argument("--json", action="store_true", help="Print complete data as JSON")
    args = parser.parse_args()

    curriculum = FIREWALL_CURRICULUM
    curriculum.validate()
    if args.json:
        print(json.dumps(curriculum.to_dict(), ensure_ascii=False, indent=2))
        return

    print(curriculum.title)
    print("=" * len(curriculum.title))
    for section in curriculum.sections:
        print(f"\n{section.id}: {section.title}")
        print(f"  Cel: {section.learning_goal}")
        print("  Lekcje:")
        for lesson in section.lessons:
            print(f"    - {lesson.id}: {lesson.title}")
        print("  Ćwiczenia (na razie SPECYFIKACJE, nie działają w symulatorze):")
        for ex in section.exercises:
            print(f"    - {ex.id} [{ex.difficulty.value} / {ex.kind.value}]: {ex.title}")

    print("\nPODSUMOWANIE:")
    print(f"  Sekcje: {len(curriculum.sections)}")
    print(f"  Konspekty lekcji: {sum(len(s.lessons) for s in curriculum.sections)}")
    print(f"  Specyfikacje ćwiczeń: {sum(len(s.exercises) for s in curriculum.sections)}")
    print("  Działające ćwiczenia: 0 (kolejny etap)")


if __name__ == "__main__":
    main()
