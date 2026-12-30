import type { Meta, StoryObj } from "@storybook/react";
import { Provider } from "@/components/ui/provider";
import TalksYearGroup, { type ArchiveEntry } from "@/routes/(site)/_main/talks/-components/talks-year-group";
import { talksStorySlides } from "./talks-story-data";

const toEntries = (slides: typeof talksStorySlides): ArchiveEntry[] =>
    slides.map((slide) => ({
        kind: "slide",
        key: `slide:${slide.id}`,
        sortDate: slide.presentationDate ?? slide.lastUpdate ?? "",
        slide,
    }));

const meta: Meta<typeof TalksYearGroup> = {
    title: "routes/(site)/_main/talks/TalksYearGroup",
    component: TalksYearGroup,
    tags: ["autodocs"],
    parameters: {
        layout: "centered",
    },
    decorators: [
        (Story) => (
            <Provider>
                <div style={{ width: 1200, minWidth: 1200, padding: 24 }}>
                    <Story />
                </div>
            </Provider>
        ),
    ],
    args: {
        year: 2024,
        entries: toEntries(talksStorySlides.slice(0, 2)),
        countLabel: "02 Entries",
    },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThreeItems: Story = {
    args: {
        year: 2025,
        entries: toEntries(talksStorySlides),
        countLabel: "03 Entries",
    },
};
