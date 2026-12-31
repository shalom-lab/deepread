# Reading a medical paper with AI in Zotero, from study design to Table 4

The abstract says the study was cluster randomized. Who exactly was randomized? A results table gives a rate ratio below one. How much confidence should you place in that estimate?

DeepRead puts an AI conversation beside the PDF in Zotero. You can ask about the design, follow up on a result, and keep the answers you check as a note under the paper. We’ll use [an influenza trial by Aiello and colleagues in PLOS ONE](https://doi.org/10.1371/journal.pone.0029744) to work through both questions.

![The published paper next to the DeepRead conversation in Zotero](reader.png)

*Figure 1. Captured in Zotero with DeepRead v0.12.31. The example answers were prepared from the published paper to demonstrate the interface. No live model was used.*

## Start with the study design

Open the PDF and check the title and attachment in the reading panel. A Zotero record may have several files. The ones you select go to your configured provider when you send a request. Only attach material you have permission to share.

The abstract gives three counts in one sentence. To find out what belongs in the methods column of an evidence table, ask a focused question.

> What was the unit of randomization? Distinguish the participant count from the number of units randomized. Cite the pages.

![A question about the methods typed directly into the reading panel](question.png)

*Figure 2. Ask in your own words. You can start without creating a preset.*

Check the answer against the paragraph headed *Randomization and intervention* on page two. The authors explain that a residence house could be a floor, a wing, or a corridor whose occupants shared facilities. With that definition in hand, the three counts fall into place.

| What the count describes | Entry for this trial |
|---|---|
| Participants | 1,178 young adults |
| Units randomized | 37 residence houses |
| Buildings | 5 residence halls |

This distinction changes what you put on a journal club slide. There were 1,178 participants, but assignment took place at the level of the 37 houses.

## Follow up on a result in Table 4

Keep the conversation open and ask a second question. Name the intervention, comparator and outcome. This matters because the paper reports both influenza-like illness and laboratory-confirmed influenza.

> In Table 4, how should I interpret the adjusted rate ratio for confirmed influenza, masks plus hand hygiene versus control?

![The example answer includes a point estimate and its confidence interval](result.png)

*Figure 3. Check the adjusted model in Table 4 on page six of the PDF.*

The adjusted rate ratio for this comparison was **0.57, with a 95% confidence interval of 0.26–1.24**. The point estimate is below one, but the interval includes one. This comparison did not reach statistical significance. Reporting a proven 43% reduction would overstate what this estimate tells us.

That is a useful place to pause an AI conversation. Ask which row supports the interpretation, then read the column headings and footnotes yourself.

## Keep the evidence with the paper

Select the two answers you checked and choose **Save to Note**. DeepRead creates a child note under the article. Open it in Zotero and add your own interpretation. For example, put the unit of assignment on the methods slide and report the interval alongside the estimate on the results slide.

![Preview of a saved note containing both answers](note.png)

*Figure 4. A preview of the saved child note, with page references for the design and the result.*

If you find yourself repeating a question, save it as a preset. Pin it to place a shortcut above the input. Click the shortcut to send it immediately, or use **Fill** to edit the question first.

## Use the floating panel for library work

After reading, switch to the floating panel to organize your references. Select the records you want to work on and request a filename proposal. Review the current and proposed names, then select only the changes you want applied.

![A proposed attachment rename in the floating panel](organize.png)

*Figure 5. A sample review in the floating panel. No file was renamed in this demonstration.*

[Download DeepRead](https://github.com/shalom-lab/deepread/releases/latest), install the XPI from Zotero’s plugin manager, and configure Gemini, OpenAI or DeepSeek in DeepRead settings. File support and charges vary by provider and model. To start, choose one result you find hard to interpret and ask what the numbers in that row mean.

---

**Source**　[Aiello AE, Perez V, Coulborn RM, Davis BM, Uddin M, Monto AS. PLOS ONE. 2012, 7(1), e29744.](https://doi.org/10.1371/journal.pone.0029744) Article licensed under CC BY. The screenshots display the paper in Zotero. The table and commentary are adapted for this reading example, which offers no medical advice.
